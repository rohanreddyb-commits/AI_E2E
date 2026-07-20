import type { Page, Locator } from 'playwright';
import { ExecutionMetadata, HealingContext, HealingResult, ActionType } from '../core/types';
import { IntentEngine } from '../core/intent-engine';
import { DOMEngine } from '../core/dom-engine';
import { VerificationEngine } from '../services/verification-engine';
import { LearningEngine } from '../services/learning-engine';
import { HealingCircuitBreaker } from '../core/circuit-breaker';
import { healLog, healWarn } from '../core/logger';

type ActionExecutor = (locator: Locator, value?: string) => Promise<void>;

const ACTION_EXECUTORS: Partial<Record<ActionType, ActionExecutor>> = {
  CLICK: (locator) => locator.click({ timeout: 5000 }),
  INPUT: (locator, value) => locator.fill(value || '', { timeout: 5000 }),
  HOVER: (locator) => locator.hover({ timeout: 5000 }),
  SELECT: async (locator, value) => { await locator.selectOption(value || '', { timeout: 5000 }); }
};

export class HealingPipeline {
  private intentEngine: IntentEngine;
  private domEngine: DOMEngine;
  private verificationEngine: VerificationEngine;
  private learningEngine: LearningEngine;
  private circuitBreaker: HealingCircuitBreaker;
  private healedSelectors: Set<string> = new Set(); // Track healed selectors to avoid re-heal loops
  private consecutiveLooseMutations: number = 0;

  constructor() {
    this.intentEngine = new IntentEngine();
    this.domEngine = new DOMEngine();
    this.verificationEngine = new VerificationEngine();
    this.learningEngine = new LearningEngine();
    this.circuitBreaker = new HealingCircuitBreaker();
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
      // Stage 2: Understand Business Intent
      context.intent = await this.intentEngine.determineIntent(metadata, failedSelector, action, actionValue);
      healLog('Intent', metadata, `Inferred Intent: ${JSON.stringify(context.intent)}`);

      // Stage 3: Capture Semantic Snapshot
      context.snapshot = await this.domEngine.captureSnapshot(page, context.intent.targetType);
      healLog('DOM', metadata, `Captured ${context.snapshot.elements.length} interactive elements`);

      if (context.snapshot.elements.length === 0) {
        throw new Error('No interactive elements found on page.');
      }

      // Stage 3.5: Check Historical Cache Fallback
      let historicalSelector: string | null = null;
      try {
        const { default: db } = await import('../../../db/postgres');
        const run = await db.prepare('SELECT project_id FROM runs WHERE id = ?').get(metadata.runId) as any;
        if (run && run.project_id) {
          const cached = await db.prepare(`
            SELECT healed_selector FROM healed_selectors_history
            WHERE project_id = ? AND original_selector = ? AND success_count > fail_count
            ORDER BY (success_count - fail_count) DESC, updated_at DESC
          `).get(run.project_id, failedSelector) as any;
          if (cached && cached.healed_selector) {
            historicalSelector = cached.healed_selector;
            healLog('Cache', metadata, `🎯 Cache hit! Found historical selector: ${historicalSelector}`);
          }
        }
      } catch (cacheErr) {
        healWarn('Cache', metadata, `Could not check cache: ${cacheErr}`);
      }

      // We'll collect candidates to try: first the cache (if any), then LLM.
      const selectorsToTry: string[] = [];
      if (historicalSelector) {
        selectorsToTry.push(historicalSelector);
      }

      // Stage 4: LLM Dynamic Code/Selector Generation
      if (!historicalSelector) {
        const formattedElements = context.snapshot.elements.map((el: any) => {
          const parentTag = el.parentContainer ? el.parentContainer.tag : 'Root';
          const parentRole = el.parentContainer && el.parentContainer.role ? `[role="${el.parentContainer.role}"]` : '';
          return `Parent: ${parentTag}${parentRole} -> Child: ${el.tag} #${el.id || 'none'}.${(el.classList || []).join('.')} [innerText: "${el.innerText || el.text}"] (XPath: ${el.xpath})`;
        }).slice(0, 100).join('\n');

        const systemPrompt = `You are an expert QA Automation Engineer. We need to self-heal a broken Playwright test step.
Intent Action: ${context.intent.action}
Intent Target: ${context.intent.targetType}
Expected Outcome: ${context.intent.expectedOutcome}
Failed Selector: ${failedSelector}

Available interactive elements on the page (Hierarchical view, first 100):
${formattedElements}

Strictly ignore elements that are visually hidden (isVisible=false), have zero width/height (0x0), or have aria-hidden="true".
Analyze the structural hierarchy and text content. If the exact target is missing, locate the closest functional layout equivalent within the primary navigation container.
Based on the intent and the available elements, determine the top 3 best elements that should be interacted with.
Respond ONLY with a raw JSON array of 3 strings. Do not think step-by-step. Do not include verbose descriptions or commentary. Output maximum efficiency.
["xpath1", "xpath2", "xpath3"]`;

        healLog('LLM', metadata, `Calling LLM to dynamically generate healing selector candidates...`);
        try {
          const { generateCompletion } = await import('../../../utils/ai');
          const responseText = await generateCompletion(systemPrompt, 'Generate the best xpath selector candidates.', true);

          // Defensive JSON parsing to strip markdown
          let rawJson = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
          const parsed = JSON.parse(rawJson);

          if (Array.isArray(parsed)) {
            parsed.forEach((item: any) => {
              if (typeof item === 'string') {
                selectorsToTry.push(item);
              } else if (item && item.suggestedXpath) {
                selectorsToTry.push(item.suggestedXpath);
              }
            });
          } else if (parsed.candidates && Array.isArray(parsed.candidates)) {
            parsed.candidates.forEach((c: any) => {
              if (c.suggestedXpath) selectorsToTry.push(c.suggestedXpath);
            });
          } else if (parsed.suggestedXpath) {
            // Fallback if it returned just one object instead of an array
            selectorsToTry.push(parsed.suggestedXpath);
          }
        } catch (llmErr: any) {
          healWarn('LLM', metadata, `LLM generation failed or timed out: ${llmErr.message}`);
        }
      }

      if (selectorsToTry.length === 0) {
        // Fallback: If everything fails, try URL mutation matching fallback
        healLog('Pipeline', metadata, `No selectors found, falling back to URL mutation verification.`);
        const verificationResult = await this.verificationEngine.verifyAction(page, { element: {} as any, confidence: 1, scores: {} }, context);
        if (verificationResult.success) {
          this.recordOutcome(metadata, context, verificationResult, healingStartTime);
          return verificationResult;
        }
        throw new Error('LLM failed to generate a valid selector and no cache found.');
      }

      healLog('Verify', metadata, `Running parallel pre-flight checks for ${selectorsToTry.length} candidates...`);
      const preFlightResults = await Promise.all(
        selectorsToTry.map(async (xpath) => {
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

        if (context.intent.targetType) {
          const intentLower = context.intent.targetType.toLowerCase();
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

        try {
          const locator = page.locator(`xpath=${xpath}`).first();

          if (context.intent.action === 'VERIFY') {
            const exists = await locator.count() > 0;
            const isVisible = await locator.isVisible().catch(() => false);

            if (exists && isVisible) {
              const verificationResult = await this.verificationEngine.verifyAction(page, candidate, context);
              if (verificationResult.success) {
                this.healedSelectors.add(selectorKey);
                this.recordOutcome(metadata, context, verificationResult, healingStartTime);
                return verificationResult;
              }
            }
          } else {
            // Execute Action via the strategy map
            const executor = ACTION_EXECUTORS[context.intent.action];
            if (executor) {
              await executor(locator, actionValue);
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
              healLog('Success', metadata, `Healing SUCCESS via ${verificationResult.verifiedMethod}`);
              this.healedSelectors.add(selectorKey);
              this.recordOutcome(metadata, context, verificationResult, healingStartTime);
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
            this.recordOutcome(metadata, context, fallbackVerify, healingStartTime);
            return fallbackVerify;
          }
        }
      }

      throw new Error('All healing candidates exhausted without verification success.');

    } catch (pipelineError: any) {
      const finalResult: HealingResult = {
        success: false,
        executionTimeMs: Date.now() - healingStartTime,
        error: pipelineError.message
      };
      this.recordOutcome(metadata, context, finalResult, healingStartTime);
      return finalResult;
    }
  }

  private recordOutcome(metadata: ExecutionMetadata, context: HealingContext, result: HealingResult, healingStartTime: number): void {
    this.circuitBreaker.recordAttempt(result.success, Date.now() - healingStartTime);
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
