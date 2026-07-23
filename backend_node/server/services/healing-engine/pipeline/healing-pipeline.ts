import type { Page, Locator } from 'playwright';
import { ExecutionMetadata, HealingContext, HealingResult, ActionType, HealingTimeoutException, StateDerailmentException } from '../core/types';
import { IntentEngine } from '../core/intent-engine';
import { DOMEngine } from '../core/dom-engine';
import { VerificationEngine } from '../services/verification-engine';
import { LearningEngine } from '../services/learning-engine';
import { HealingCircuitBreaker } from '../core/circuit-breaker';
import { PageFingerprintEngine } from '../core/fingerprint-engine';
import { WorkflowContextEngine } from '../core/workflow-context';
import { CandidateRanker } from '../core/candidate-ranker';
import { HistoricalHealingStore } from '../services/historical-healing-store';
import { WorkflowPatternStore } from '../services/workflow-pattern-store';
import { executionStrategyEngine } from '../core/execution-strategy-engine';
import { healingMetrics, ResolutionSource } from '../core/healing-metrics';
import { healLog, healWarn } from '../core/logger';
import { heallocatorCache } from '../services/heallocator-cache';
import db from '../../../db/sqlite';
import { generateCompletion } from '../../../utils/ai';

type ActionExecutor = (locator: Locator, value?: string) => Promise<void>;

const ACTION_EXECUTORS: Partial<Record<ActionType, ActionExecutor>> = {
  CLICK: async (locator) => {
    await locator.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {});
    try {
      await locator.click({ timeout: 4000 });
    } catch (err: any) {
      if (err.message && (err.message.includes('intercepts pointer events') || err.message.includes('Timeout'))) {
        await locator.click({ force: true, timeout: 3000 });
      } else {
        throw err;
      }
    }
  },
  INPUT: async (locator, value) => {
    await locator.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {});
    try {
      await locator.fill(value || '', { timeout: 4000 });
    } catch (err: any) {
      if (err.message && (err.message.includes('intercepts pointer events') || err.message.includes('Timeout'))) {
        await locator.fill(value || '', { force: true, timeout: 3000 });
      } else {
        throw err;
      }
    }
  },
  HOVER: async (locator) => {
    await locator.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {});
    await locator.hover({ timeout: 5000 });
  },
  SELECT: async (locator, value) => {
    await locator.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {});
    await locator.selectOption(value || '', { timeout: 5000 });
  }
};

// Candidates carrying a CandidateRanker score >= this bar are treated as
// "high confidence": if the STANDARD executor fails, ExecutionStrategyEngine
// is given a chance to retry via scroll/hover/force/focus before the
// candidate is abandoned. Below this bar, a single-shot attempt is enough.
const HIGH_CONFIDENCE_SCORE = 0.85;

interface ScoredSelector {
  xpath: string;
  score: number;
}

export class HealingPipeline {
  private intentEngine: IntentEngine;
  private domEngine: DOMEngine;
  private verificationEngine: VerificationEngine;
  private learningEngine: LearningEngine;
  private circuitBreaker: HealingCircuitBreaker;
  private fingerprintEngine: PageFingerprintEngine;
  private workflowEngine: WorkflowContextEngine;
  private candidateRanker: CandidateRanker;
  private historicalStore: HistoricalHealingStore;
  private workflowPatternStore: WorkflowPatternStore;
  private healedSelectors: Set<string> = new Set(); // Track healed selectors to avoid re-heal loops
  private consecutiveLooseMutations: number = 0;

  constructor() {
    this.intentEngine = new IntentEngine();
    this.domEngine = new DOMEngine();
    this.verificationEngine = new VerificationEngine();
    this.learningEngine = new LearningEngine();
    this.circuitBreaker = new HealingCircuitBreaker();
    this.fingerprintEngine = new PageFingerprintEngine();
    this.workflowEngine = new WorkflowContextEngine();
    this.candidateRanker = new CandidateRanker();
    this.historicalStore = new HistoricalHealingStore();
    this.workflowPatternStore = new WorkflowPatternStore();
  }

  public async heal(
    page: Page,
    metadata: ExecutionMetadata,
    failedSelector: string,
    action: string,
    actionValue?: string
  ): Promise<HealingResult> {
    const healingStartTime = Date.now();
    const GLOBAL_TIMEOUT_MS = Number(process.env.HEALING_TIMEOUT_MS ?? '120000');

    if (!page || page.isClosed()) {
      return {
        success: false,
        executionTimeMs: Date.now() - healingStartTime,
        error: 'Target page, context or browser has been closed'
      };
    }

    // Circuit breaker: fail fast on a degenerate run without touching the DOM or any LLM.
    const tripReason = this.circuitBreaker.checkOpen(metadata.runId);
    if (tripReason) {
      return {
        success: false,
        executionTimeMs: Date.now() - healingStartTime,
        error: `circuit_open: ${tripReason}`
      };
    }

    // Check if we've already healed this selector in this run
    const selectorKey = `${failedSelector}-${action}`;
    if (this.healedSelectors.has(selectorKey)) {
      healLog('Pipeline', metadata, `⚠️ Selector ${failedSelector} already healed. Skipping to avoid loop.`);
      return {
        success: false,
        executionTimeMs: 0,
        error: 'Selector already healed in this run - possible infinite loop detected'
      };
    }

    healLog('Pipeline', metadata, `🚀 Initiating healing for selector: ${failedSelector}`);
    healingMetrics.beginAttempt();

    // Stage 0: Check heallocator.json cache for instant recovery
    const cachedEntry = heallocatorCache.get(failedSelector, { action });
    if (cachedEntry && cachedEntry.healedSelector) {
      healLog('Cache', metadata, `⚡ Heallocator cache hit for "${failedSelector}" -> "${cachedEntry.healedSelector}"`);
      const cachedLoc = page.locator(cachedEntry.healedSelector).first();
      try {
        if (await cachedLoc.count() > 0 && await cachedLoc.isVisible().catch(() => false)) {
          const actionEnum: ActionType = action === 'type' ? 'INPUT' : (action.toUpperCase() as ActionType);
          const executor = ACTION_EXECUTORS[actionEnum];
          if (executor) {
            await executor(cachedLoc, actionValue);
          } else {
            await cachedLoc.click({ timeout: 5000 });
          }
          this.healedSelectors.add(selectorKey);
          healingMetrics.recordSource('historical-exact');
          healingMetrics.endAttempt(metadata.runId);
          return {
            success: true,
            healedSelector: cachedEntry.healedSelector,
            healedXPath: cachedEntry.healedXPath,
            executionTimeMs: Date.now() - healingStartTime,
            confidence: cachedEntry.confidence || 0.95
          };
        }
      } catch (cacheErr: any) {
        healWarn('Cache', metadata, `Cached selector "${cachedEntry.healedSelector}" failed execution: ${cacheErr.message}. Evicting from cache and falling through to AI pipeline.`);
        heallocatorCache.evict(failedSelector);
      }
    }

    // Stage 1: Stabilization
    try {
      await page.waitForLoadState('networkidle', { timeout: 2000 });
    } catch (e) {
      // Proceed even if not fully idle
    }

    const scratchpadNotes: import('../core/types').ScratchpadEntry[] = [
      {
        stage: 'INITIATE',
        timestamp: new Date().toISOString(),
        note: `Initiated self-healing for failed selector: ${failedSelector} (${action})`
      }
    ];

    const context: HealingContext = {
      metadata,
      failedSelector,
      errorMessage: 'Element not found or not interactable',
      snapshot: { url: '', title: '', viewport: { width: 0, height: 0 }, elements: [] },
      scratchpad: {
        goal: metadata.businessStory || `Execute ${action} on ${failedSelector}`,
        failedSelector,
        notes: scratchpadNotes
      }
    };

    try {
      // Stage 1.5: Resolve project once up front - both the workflow-pattern lookup and
      // the historical store need it, and re-querying per stage wastes a DB round trip.
      let projectId: string | null = null;
      try {
        const run = await db.prepare('SELECT project_id FROM runs WHERE id = ?').get(metadata.runId) as any;
        projectId = run?.project_id || null;
      } catch (projectErr) {
        healWarn('Pipeline', metadata, `Could not resolve project id: ${projectErr}`);
      }

      // Stage 2: Understand Business Intent. Resolution order: workflow memory (if this exact
      // step sequence was seen before with high confidence) -> keyword heuristic -> LLM.
      const workflowMemoryMatch = projectId
        ? await this.workflowPatternStore.findConfidentMatch(projectId, metadata.previousSteps || [], metadata.stepId)
        : null;

      context.intent = await this.intentEngine.determineIntent(
        metadata, failedSelector, action, actionValue,
        workflowMemoryMatch ? { targetType: workflowMemoryMatch.targetTypeHint, confidence: workflowMemoryMatch.confidence } : undefined
      );
      healLog('Intent', metadata, `Inferred Intent: ${JSON.stringify(context.intent)}`);
      context.scratchpad?.notes.push({
        stage: 'INTENT_ANALYSIS',
        timestamp: new Date().toISOString(),
        note: `Inferred intent target: ${context.intent.targetType}`,
        details: { action: context.intent.action, expectedOutcome: context.intent.expectedOutcome }
      });

      if (workflowMemoryMatch) {
        context.workflowIntent = workflowMemoryMatch.workflowIntent;
        healingMetrics.recordWorkflowPatternHit();
      } else {
        context.workflowIntent = this.workflowEngine.inferWorkflowIntent(
          metadata.previousSteps || [], context.intent, metadata.businessStory
        );
      }

      // Stage 3: Capture Semantic Snapshot (heuristically scored/sorted, no LLM)
      context.snapshot = await this.domEngine.captureSnapshot(page, context.intent.targetType);
      healLog('DOM', metadata, `Captured ${context.snapshot.elements.length} interactive elements`);

      if (context.snapshot.elements.length === 0) {
        throw new Error('No interactive elements found on page.');
      }

      // Stage 3.4: Page fingerprint (pure heuristic, no LLM/DB - derived from the snapshot above)
      context.fingerprint = this.fingerprintEngine.generate(context.snapshot);
      healLog('DOM', metadata, `Fingerprint=${context.fingerprint.hash} Workflow=${context.workflowIntent}`);

      // Stage 3.5: Historical healing reuse - exact selector match first, then
      // fingerprint/intent similarity across previously healed pages (heuristic, DB-backed).
      let historicalSelector: string | null = null;
      let historicalMatchMethod: 'exact' | 'similar' | null = null;
      if (projectId) {
        try {
          const match = await this.historicalStore.findBestMatch(projectId, failedSelector, context.intent, context.fingerprint);
          if (match) {
            historicalSelector = match.healedSelector;
            historicalMatchMethod = match.method;
            healLog('Cache', metadata, `🎯 Historical reuse (${match.method}, score=${match.score.toFixed(2)}): ${historicalSelector}`);
          }
        } catch (cacheErr) {
          healWarn('Cache', metadata, `Could not check cache: ${cacheErr}`);
        }
      }

      // Stage 3.6: Weighted candidate ranking over the pre-scored DOM snapshot -
      // intent, accessibility, workflow fit, historical success, DOM/text similarity.
      // No LLM involved; this is what the LLM used to be asked to do from scratch.
      const rankedCandidates = this.candidateRanker.rank(context, context.workflowIntent, historicalSelector);
      const heuristicCandidates: ScoredSelector[] = rankedCandidates.slice(0, 5).map(c => ({ xpath: c.xpath, score: c.score }));
      if (heuristicCandidates.length > 0) {
        healLog('DOM', metadata, `Ranked candidates: ${heuristicCandidates.map(c => `${c.xpath}(${c.score.toFixed(2)})`).join(', ')}`);
      }

      const primaryCandidates: ScoredSelector[] = [];
      if (historicalSelector) primaryCandidates.push({ xpath: historicalSelector, score: 1 });
      for (const candidate of heuristicCandidates) {
        if (!primaryCandidates.some(p => p.xpath === candidate.xpath)) primaryCandidates.push(candidate);
      }

      // Stage 4: Gemini Candidate Generation - invoke Gemini to synthesize intelligent candidates
      const llmCandidates = await this.generateLLMCandidates(context, failedSelector, metadata);
      const llmXpaths = llmCandidates.map(xpath => ({ xpath, score: 0.9 })); // Gemini synthesized candidates get high score

      // Merge historical, Gemini LLM, and heuristic candidates
      const combinedCandidates: ScoredSelector[] = [];
      const addedXpaths = new Set<string>();

      if (historicalSelector) {
        combinedCandidates.push({ xpath: historicalSelector, score: 1 });
        addedXpaths.add(historicalSelector);
      }

      for (const candidate of llmXpaths) {
        if (!addedXpaths.has(candidate.xpath)) {
          combinedCandidates.push(candidate);
          addedXpaths.add(candidate.xpath);
        }
      }

      for (const candidate of heuristicCandidates) {
        if (!addedXpaths.has(candidate.xpath)) {
          combinedCandidates.push(candidate);
          addedXpaths.add(candidate.xpath);
        }
      }

      let result = await this.tryCandidateList(
        combinedCandidates, page, context, actionValue, healingStartTime, GLOBAL_TIMEOUT_MS
      );
      let source: ResolutionSource = 'none';

      if (result) {
        const wonXpath = result.selectedCandidate?.element?.xpath;
        if (wonXpath && wonXpath === historicalSelector) {
          source = historicalMatchMethod === 'similar' ? 'historical-similar' : 'historical-exact';
        } else if (wonXpath && llmCandidates.includes(wonXpath)) {
          source = 'llm';
        } else {
          source = 'heuristic-ranked';
        }
      } else if (combinedCandidates.length === 0) {
        healLog('Pipeline', metadata, `No selectors found, falling back to URL mutation verification.`);
        const verificationResult = await this.verificationEngine.verifyAction(page, { element: {} as any, confidence: 1, scores: {} as any } as any, context);
        if (verificationResult.success) {
          this.recordOutcome(metadata, context, verificationResult, healingStartTime, 'heuristic-ranked');
          return verificationResult;
        }
      }

      if (!result) {
        throw new Error('All healing candidates exhausted without verification success.');
      }

      healLog('Success', metadata, `Healing SUCCESS via ${result.verifiedMethod} (source=${source})`);
      this.healedSelectors.add(selectorKey);
      this.recordOutcome(metadata, context, result, healingStartTime, source);
      return result;

    } catch (pipelineError: any) {
      const finalResult: HealingResult = {
        success: false,
        executionTimeMs: Date.now() - healingStartTime,
        error: pipelineError.message
      };
      this.recordOutcome(metadata, context, finalResult, healingStartTime, 'none');
      return finalResult;
    }
  }

  /**
   * Asks Gemini LLM to analyze the snapshot and failure context to synthesize candidate locators.
   */
  private async generateLLMCandidates(
    context: HealingContext,
    failedSelector: string,
    metadata: ExecutionMetadata
  ): Promise<string[]> {
    const candidates: string[] = [];
    const formattedElements = context.snapshot.elements.map((el: any) => {
      const parentTag = el.parentContainer ? el.parentContainer.tag : 'Root';
      const parentRole = el.parentContainer && el.parentContainer.role ? `[role="${el.parentContainer.role}"]` : '';
      const attrs = [
        el.testId ? `data-testid="${el.testId}"` : null,
        el.role ? `role="${el.role}"` : null,
        el.ariaLabel ? `aria-label="${el.ariaLabel}"` : null,
        el.placeholder ? `placeholder="${el.placeholder}"` : null,
        el.name ? `name="${el.name}"` : null,
        el.id ? `id="${el.id}"` : null,
        el.type ? `type="${el.type}"` : null,
      ].filter(Boolean).join(' ');

      return `Parent: ${parentTag}${parentRole} -> Element: <${el.tag} ${attrs}> innerText: "${(el.innerText || el.text || '').trim().slice(0, 60)}" (XPath: ${el.xpath})`;
    }).slice(0, 100).join('\n');

    const systemPrompt = `You are an expert QA Automation Engineer using Google Gemini.
We need to self-heal a broken Playwright test step.
Action Attempted: ${context.intent?.action}
Target Intent: ${context.intent?.targetType}
Expected Outcome: ${context.intent?.expectedOutcome}
Failed Selector: ${failedSelector}

Available interactive elements on the page (first 100 elements with parent hierarchy & attributes):
${formattedElements}

CRITICAL SELECTOR SELECTION RULES:
1. PRODUCT LINKS (targetType contains 'PRODUCT' or 'SEARCH_RESULT'): You MUST target main search result title heading links (e.g. //div[contains(@data-component-type, 's-search-result')]//h2/a or //div[contains(@data-component-type, 's-search-result')]//h2//a[contains(@href, '/dp/')]). Do NOT target product image anchors without h2 or star rating buttons. NEVER use bare un-scoped //a[contains(@href, '/dp/')] as it matches hidden widget/carousel accessory items.
2. ADD TO CART BUTTONS (targetType contains 'ADD_TO_CART'): Target //input[@id='add-to-cart-button'] or //input[@name='submit.add-to-cart'] or //button[@name='submit.add-to-cart'] or //input[contains(@id, 'add-to-cart')].
3. For other intents, provide precise, robust XPath starting with //.
4. Strictly ignore elements that are visually hidden, disabled, or inside ad iframes.
5. Prefer attribute-based selectors (id, data-testid, name) over text or aria-label when available.

Analyze the interactive elements and determine the top 3-5 best selectors to fulfill the intent.
Respond with a JSON object:
{
  "candidates": [
    { "suggestedXpath": "selector_here", "confidence": 0.95, "reasoning": "brief explanation" }
  ]
}`;

    healLog('LLM', metadata, `Calling Google Gemini to synthesize self-healing selector candidates...`);
    healingMetrics.markLLMUsed();
    try {
      const responseText = await generateCompletion(systemPrompt, 'Generate the best xpath selector candidates.', true);

      let rawJson = responseText.replace(/```json\n?/gi, '').replace(/```\n?/gi, '').trim();
      const parsed = JSON.parse(rawJson);

      if (Array.isArray(parsed)) {
        parsed.forEach((item: any) => {
          if (typeof item === 'string') {
            candidates.push(item);
          } else if (item && item.suggestedXpath) {
            candidates.push(item.suggestedXpath);
          }
        });
      } else if (parsed.candidates && Array.isArray(parsed.candidates)) {
        parsed.candidates.forEach((c: any) => {
          if (c.suggestedXpath) candidates.push(c.suggestedXpath);
          else if (typeof c === 'string') candidates.push(c);
        });
      } else if (parsed.suggestedXpath) {
        candidates.push(parsed.suggestedXpath);
      }
      healLog('LLM', metadata, `Gemini generated ${candidates.length} self-healing candidates: ${candidates.join(', ')}`);
    } catch (llmErr: any) {
      healWarn('LLM', metadata, `Gemini candidate generation failed or timed out: ${llmErr.message}`);
    }
    return candidates;
  }

  /**
   * Pre-flights, executes, and verifies a list of scored selector candidates in order.
   * Candidates at/above HIGH_CONFIDENCE_SCORE get ExecutionStrategyEngine's alternate
   * interaction strategies (scroll/hover/force/focus/retry) before being abandoned -
   * most "broken" high-confidence locators are actually an interaction issue, not a
   * wrong selector. Returns the first successful HealingResult, or null if none succeeded.
   */
  private async tryCandidateList(
    selectorsToTry: ScoredSelector[],
    page: Page,
    context: HealingContext,
    actionValue: string | undefined,
    healingStartTime: number,
    GLOBAL_TIMEOUT_MS: number
  ): Promise<HealingResult | null> {
    if (selectorsToTry.length === 0) return null;
    const metadata = context.metadata;
    const intent = context.intent!;
    const scoreByXpath = new Map(selectorsToTry.map(c => [c.xpath, c.score]));

    healLog('Verify', metadata, `Running parallel pre-flight checks for ${selectorsToTry.length} candidates...`);
    const preFlightResults = await Promise.all(
      selectorsToTry.map(async ({ xpath }) => {
        try {
          const passes = await this.verificationEngine.preFlightCheck(page, xpath);
          return { xpath, passes };
        } catch {
          return { xpath, passes: false };
        }
      })
    );
    const validSelectors = preFlightResults.filter(r => r.passes).map(r => r.xpath);
    healLog('Verify', metadata, `${validSelectors.length}/${selectorsToTry.length} candidates passed pre-flight check.`);

    for (const xpath of validSelectors) {
      // Global timeout check
      if (Date.now() - healingStartTime > GLOBAL_TIMEOUT_MS) {
        throw new HealingTimeoutException(`Healing time budget exceeded (${GLOBAL_TIMEOUT_MS}ms). Aborting fallback loop.`);
      }

      // Strict Verification Validation: discarding irrelevant domains
      const candidateElement = context.snapshot.elements.find((el: any) => el.xpath === xpath)
        || { xpath: xpath, tag: 'unknown', text: 'Generated/Cached', innerText: '', cssPath: '' };

      if (intent.targetType) {
        const intentLower = intent.targetType.toLowerCase();
        const textLower = (candidateElement.innerText || candidateElement.text || '').toLowerCase();

        const unrelatedRegex = /fitness|language|sports|travel/i;
        if (intentLower.includes('electronic') && unrelatedRegex.test(textLower)) {
          healLog('Verify', metadata, `🚫 Candidate rejected by strict intent regex (Intent: ${intentLower}, Text: ${textLower})`);
          continue;
        }
      }

      const candidate: any = {
        element: candidateElement,
        confidence: 0.95,
        scores: { roleMatch: 1 } // Bypass heuristic scores
      };
      const isHighConfidence = (scoreByXpath.get(xpath) ?? 0) >= HIGH_CONFIDENCE_SCORE;

      try {
        const locator = this.verificationEngine.getLocator(page, xpath);

        if (intent.action === 'VERIFY') {
          const exists = await locator.count() > 0;
          const isVisible = await locator.isVisible().catch(() => false);

          if (exists && isVisible) {
            const verificationResult = await this.verificationEngine.verifyAction(page, candidate, context);
            if (verificationResult.success) {
              return verificationResult;
            }
          }
        } else {
          // Execute Action - high-confidence candidates get alternate interaction
          // strategies (scroll/hover/force/focus/retry) before giving up.
          if (isHighConfidence) {
            const recovery = await executionStrategyEngine.executeWithRecovery(locator, intent.action, actionValue);
            if (!recovery.success) {
              throw new Error(recovery.error || 'All execution strategies failed');
            }
            if (recovery.strategy !== 'STANDARD') {
              healLog('Recovery', metadata, `High-confidence candidate ${xpath} recovered via ${recovery.strategy}`);
            }
          } else {
            const executor = ACTION_EXECUTORS[intent.action];
            if (executor) {
              await executor(locator, actionValue);
            }
          }

          const verificationResult = await this.verificationEngine.verifyAction(page, candidate, context);
          if (verificationResult.success) {
            if (verificationResult.verifiedMethod?.includes('URL_MUTATION')) {
              this.consecutiveLooseMutations++;
              if (this.consecutiveLooseMutations >= 3) {
                throw new StateDerailmentException('State derailed: 3 consecutive loose URL mutations detected.');
              }
            } else {
              this.consecutiveLooseMutations = 0;
            }
            return verificationResult;
          } else {
            healLog('Verify', metadata, `🚫 Verification FAILED for candidate selector ${xpath} (${verificationResult.verifiedMethod || 'UNVERIFIED'}). Evicting cache and rolling back.`);
            heallocatorCache.evict(context.failedSelector);
            if (metadata.projectId) {
              await this.historicalStore.recordHistoricalFailure(metadata.projectId, context.failedSelector, xpath);
            }
          }
        }
      } catch (execError: any) {
        // Check if the action actually succeeded by triggering page navigation or state change
        try {
          const postExecVerification = await this.verificationEngine.verifyAction(page, candidate, context);
          if (postExecVerification && postExecVerification.success) {
            healLog('Success', metadata, `Action succeeded via ${postExecVerification.verifiedMethod} despite click notice: ${execError.message}`);
            return postExecVerification;
          }
        } catch (_) {}

        healLog('Failure', metadata, `Execution error for selector ${xpath}: ${execError.message}. Evicting cache entry.`);
        heallocatorCache.evict(context.failedSelector);
        if (metadata.projectId) {
          await this.historicalStore.recordHistoricalFailure(metadata.projectId, context.failedSelector, xpath);
        }

        const errMsg = execError.message.toLowerCase();
        if (errMsg.includes('not an <input>') || errMsg.includes('not visible') || errMsg.includes('role') || errMsg.includes('intercepted') || errMsg.includes('not checkable')) {
          healLog('Verify', metadata, `Hard Guard triggered: Structural mismatch detected. Fast failing candidate.`);
          continue;
        }
      }
    }

    return null;
  }

  private recordOutcome(
    metadata: ExecutionMetadata,
    context: HealingContext,
    result: HealingResult,
    healingStartTime: number,
    source: ResolutionSource
  ): void {
    result.scratchpad = context.scratchpad;
    this.circuitBreaker.recordAttempt(result.success, Date.now() - healingStartTime);
    if (result.success) {
      healingMetrics.recordSource(source);
      const el = result.selectedCandidate?.element;
      const healedSelector = result.healedSelector || (el ? (el.id ? `${el.tag}#${el.id}` : (el.cssPath || el.xpath)) : null);
      if (healedSelector) {
        heallocatorCache.set(context.failedSelector, {
          healedSelector: healedSelector,
          healedXPath: result.healedXPath || el?.xpath,
          confidence: result.confidence || 0.95,
          verificationMethod: result.verificationMethod || 'AI_HEALED'
        });
      }
    }
    healingMetrics.endAttempt(metadata.runId);
    // Fire-and-forget; a learning-engine failure must never fail the healing attempt itself.
    this.learningEngine.recordAttempt(context, result).catch((err) => {
      healWarn('Learning', metadata, `recordAttempt failed: ${err.message}`);
    });
  }

  // Reset the healed selectors cache (call between test runs, if a pipeline instance is ever reused)
  public resetHealingCache(): void {
    this.healedSelectors.clear();
    this.consecutiveLooseMutations = 0;
  }
}
