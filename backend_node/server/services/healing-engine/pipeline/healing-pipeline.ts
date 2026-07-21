import type { Page, Locator } from 'playwright';
import { ExecutionMetadata, HealingContext, HealingResult, ActionType } from '../core/types';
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

type ActionExecutor = (locator: Locator, value?: string) => Promise<void>;

const ACTION_EXECUTORS: Partial<Record<ActionType, ActionExecutor>> = {
  CLICK: (locator) => locator.click({ timeout: 5000 }),
  INPUT: (locator, value) => locator.fill(value || '', { timeout: 5000 }),
  HOVER: (locator) => locator.hover({ timeout: 5000 }),
  SELECT: async (locator, value) => { await locator.selectOption(value || '', { timeout: 5000 }); }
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
    const GLOBAL_TIMEOUT_MS = 30000;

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

    // Stage 1: Stabilization
    try {
      await page.waitForLoadState('networkidle', { timeout: 2000 });
    } catch (e) {
      // Proceed even if not fully idle
    }

    const context: HealingContext = {
      metadata,
      failedSelector,
      errorMessage: 'Element not found or not interactable',
      snapshot: { url: '', title: '', viewport: { width: 0, height: 0 }, elements: [] }
    };

    try {
      // Stage 1.5: Resolve project once up front - both the workflow-pattern lookup and
      // the historical store need it, and re-querying per stage wastes a DB round trip.
      let projectId: string | null = null;
      try {
        const { default: db } = await import('../../../db/postgres');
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

      // Try cache + heuristic candidates fully (preflight + high-confidence-recovery execute + verify)
      // before ever spending an LLM call.
      let result = await this.tryCandidateList(
        primaryCandidates, page, context, actionValue, healingStartTime, GLOBAL_TIMEOUT_MS
      );
      let source: ResolutionSource = 'none';
      if (result) {
        const wonXpath = result.selectedCandidate?.element?.xpath;
        source = wonXpath && wonXpath === historicalSelector
          ? (historicalMatchMethod === 'similar' ? 'historical-similar' : 'historical-exact')
          : 'heuristic-ranked';
      }

      // Stage 4: LLM candidate generation - last resort, only when cache + heuristics
      // produced nothing that survived execution + verification.
      if (!result) {
        const primaryXpaths = primaryCandidates.map(c => c.xpath);
        const llmCandidates = await this.generateLLMCandidates(context, failedSelector, metadata);
        const freshLlmCandidates: ScoredSelector[] = llmCandidates
          .filter(c => !primaryXpaths.includes(c))
          .map(xpath => ({ xpath, score: 0.5 })); // LLM suggestions aren't ranker-scored; treated as medium confidence
        if (freshLlmCandidates.length > 0) {
          result = await this.tryCandidateList(
            freshLlmCandidates, page, context, actionValue, healingStartTime, GLOBAL_TIMEOUT_MS
          );
          if (result) source = 'llm';
        } else if (llmCandidates.length === 0 && primaryCandidates.length === 0) {
          healLog('Pipeline', metadata, `No selectors found, falling back to URL mutation verification.`);
          const verificationResult = await this.verificationEngine.verifyAction(page, { element: {} as any, confidence: 1, scores: {} }, context);
          if (verificationResult.success) {
            this.recordOutcome(metadata, context, verificationResult, healingStartTime, 'heuristic-ranked');
            return verificationResult;
          }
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
   * Asks the LLM for candidate xpaths. Only called once cache + DOM heuristics
   * have already been tried and failed.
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
      return `Parent: ${parentTag}${parentRole} -> Child: ${el.tag} #${el.id || 'none'}.${(el.classList || []).join('.')} [innerText: "${el.innerText || el.text}"] (XPath: ${el.xpath})`;
    }).slice(0, 100).join('\n');

    const systemPrompt = `You are an expert QA Automation Engineer. We need to self-heal a broken Playwright test step.
Intent Action: ${context.intent?.action}
Intent Target: ${context.intent?.targetType}
Expected Outcome: ${context.intent?.expectedOutcome}
Failed Selector: ${failedSelector}

Available interactive elements on the page (Hierarchical view, first 100):
${formattedElements}

Strictly ignore elements that are visually hidden (isVisible=false), have zero width/height (0x0), or have aria-hidden="true".
Analyze the structural hierarchy and text content. If the exact target is missing, locate the closest functional layout equivalent within the primary navigation container.
Based on the intent and the available elements, determine the top 3 best elements that should be interacted with.
Respond ONLY with a raw JSON array of 3 strings. Do not think step-by-step. Do not include verbose descriptions or commentary. Output maximum efficiency.
["xpath1", "xpath2", "xpath3"]`;

    healLog('LLM', metadata, `Cache + DOM heuristics exhausted, calling LLM to dynamically generate healing selector candidates...`);
    healingMetrics.markLLMUsed();
    try {
      const { generateCompletion } = await import('../../../utils/ai');
      const responseText = await generateCompletion(systemPrompt, 'Generate the best xpath selector candidates.', true);

      // Defensive JSON parsing to strip markdown
      let rawJson = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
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
        });
      } else if (parsed.suggestedXpath) {
        candidates.push(parsed.suggestedXpath);
      }
    } catch (llmErr: any) {
      healWarn('LLM', metadata, `LLM generation failed or timed out: ${llmErr.message}`);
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
        const { HealingTimeoutException } = await import('../core/types');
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
        const locator = page.locator(`xpath=${xpath}`).first();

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
                const { StateDerailmentException } = await import('../core/types');
                throw new StateDerailmentException('State derailed: 3 consecutive loose URL mutations detected.');
              }
            } else {
              this.consecutiveLooseMutations = 0;
            }
            return verificationResult;
          } else {
            healLog('Verify', metadata, `Verification FAILED for selector ${xpath}.`);
          }
        }
      } catch (execError: any) {
        healLog('Failure', metadata, `Execution error for selector ${xpath}: ${execError.message}`);

        const errMsg = execError.message.toLowerCase();
        if (errMsg.includes('not an <input>') || errMsg.includes('not visible') || errMsg.includes('role') || errMsg.includes('intercepted') || errMsg.includes('not checkable')) {
          healLog('Verify', metadata, `Hard Guard triggered: Structural mismatch detected. Fast failing candidate.`);
          continue; // Skip fallback verify
        }

        // Fallback to basic URL mutation verify if element execution failed but maybe it triggered a navigation anyway?
        const fallbackVerify = await this.verificationEngine.verifyAction(page, candidate, context).catch(() => ({ success: false } as HealingResult));
        if (fallbackVerify.success) {
          healLog('Success', metadata, `Execution failed but URL mutation verified success anyway!`);
          return fallbackVerify;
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
    this.circuitBreaker.recordAttempt(result.success, Date.now() - healingStartTime);
    if (result.success) healingMetrics.recordSource(source);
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
