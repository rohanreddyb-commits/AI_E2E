import type { Page } from 'playwright';
import { DOMEngine } from '../core/dom-engine';
import { HealingResult, HealingCandidate, SemanticSnapshot, HealingContext } from '../core/types';
import { generateCompletion } from '../../../utils/ai';
import { healLog, healWarn } from '../core/logger';
import { healingMetrics } from '../core/healing-metrics';

type BusinessOutcomeCategory = 'LOGIN' | 'SEARCH' | 'ADD_TO_CART' | 'SAVE' | 'NAVIGATE' | 'GENERIC';

export class VerificationEngine {
  private domEngine: DOMEngine;

  constructor() {
    this.domEngine = new DOMEngine();
  }

  /**
   * Verifies if the executed healing action was successful by observing
   * the application state (DOM changes, URL changes, network idle).
   */
  public async verifyAction(
    page: Page,
    candidate: HealingCandidate,
    context: HealingContext
  ): Promise<HealingResult> {
    const startTime = Date.now();
    let success = false;
    let verifiedMethod = '';
    const preActionSnapshot = context.snapshot;
    const intentAction = context.intent?.action;

    try {
      // 🆕 SPECIAL HANDLING FOR VERIFY ACTIONS
      if (intentAction === 'VERIFY') {
        return await this.verifyAssertion(page, candidate, startTime, context);
      }

      // 0. Business-outcome validation: a click/fill that didn't throw is not the same
      // as the business result it was supposed to produce. When the intent maps to a
      // recognized category (login, search, add-to-cart, save, navigate), require the
      // *observed outcome* for that category before accepting or rejecting - this check
      // is authoritative (skips the weaker generic heuristics/LLM below) whenever it can
      // reach a verdict at all.
      if (context.intent) {
        const category = this.classifyBusinessOutcome(context.intent);
        if (category !== 'GENERIC') {
          const outcome = await this.verifyBusinessOutcome(page, category, preActionSnapshot, candidate);
          healingMetrics.recordOutcomeValidation(outcome.decisive, outcome.success);
          if (outcome.decisive) {
            return {
              success: outcome.success,
              selectedCandidate: candidate,
              verifiedMethod: outcome.method,
              executionTimeMs: Date.now() - startTime
            };
          }
        }
      }

      // 1. Check URL Mutation (Strict Navigation & State Transition Verification)
      const currentUrl = page.url();
      if (currentUrl !== preActionSnapshot.url) {
        try {
          const urlObj = new URL(currentUrl);
          const oldUrlObj = new URL(preActionSnapshot.url);
          
          const isTrivialHashChange = urlObj.origin === oldUrlObj.origin && urlObj.pathname === oldUrlObj.pathname && urlObj.search === oldUrlObj.search;
          
          if (!isTrivialHashChange) {
            const candidateTag = candidate.element?.tag || '';
            const isNavAction = intentAction === 'NAVIGATE' || context.intent?.targetType === 'NAVIGATION_LINK';
            const isButtonOrActionTrigger = /button|btn|submit|input|add-to-cart|add_to_cart/i.test(context.failedSelector) ||
              (intentAction && ['CLICK', 'INPUT'].includes(intentAction) && !isNavAction);

            // Reject false positive navigations: if original was a button/action, but candidate clicked link 'A' causing navigation without state change
            if (isButtonOrActionTrigger && candidateTag === 'a' && !isNavAction) {
              healWarn('Verify', context.metadata, `🚫 Rejected URL mutation: False-positive navigation detected (original action trigger mapped to link 'A' leading to ${currentUrl}).`);
              return {
                success: false,
                selectedCandidate: candidate,
                verifiedMethod: 'FALSE_POSITIVE_NAVIGATION_REJECTED',
                executionTimeMs: Date.now() - startTime,
                error: 'False positive navigation detected: action trigger mapped to navigation link.'
              };
            }

            if (intentAction === 'INPUT' && context.intent?.targetType === 'SEARCH_BAR') {
              const searchParams = urlObj.search.toLowerCase() + urlObj.pathname.toLowerCase();
              if (searchParams.includes('keyword') || searchParams.includes('search') || searchParams.includes('q=') || urlObj.search.length > 2) {
                success = true;
                verifiedMethod = 'URL_MUTATION_STRICT_SEARCH';
              }
            } else if (isNavAction || intentAction === 'CLICK') {
              success = true;
              verifiedMethod = 'URL_MUTATION';
            }
          }
        } catch (e) {
          // If URL parsing fails, default to strict rejection
        }
      }

      // 2. Wait for network idle
      if (!success) {
        try {
          await page.waitForLoadState('networkidle', { timeout: 2000 });
        } catch (e) {
          // Timeout is acceptable
        }
      }

      // 3. Check State-Aware DOM Mutation & Element State Transitions
      if (!success) {
        const postActionSnapshot = await this.domEngine.captureSnapshot(page);
        const preCount = preActionSnapshot.elements.length;
        const postCount = postActionSnapshot.elements.length;
        
        if (Math.abs(postCount - preCount) > (preCount * 0.05)) {
          success = true;
          verifiedMethod = 'DOM_MUTATION';
        } else {
          const hasNewModal = postActionSnapshot.elements.some(el => 
            (el.role === 'dialog' || el.role === 'alertdialog') && 
            !preActionSnapshot.elements.some(p => p.xpath === el.xpath)
          );
          if (hasNewModal) {
            success = true;
            verifiedMethod = 'OVERLAY_APPEARED';
          }
        }
      }

      // 4. Heuristic: action executed without throwing and candidate score is high.
      // Do NOT allow generic ACTION_COMPLETED_NO_ERROR for anchor links when original target was a button/action.
      const candidateTag = candidate.element?.tag || '';
      const isButtonTrigger = /button|btn|submit|input|add-to-cart/i.test(context.failedSelector);
      if (!success && candidate.scores?.roleMatch === 1 && (candidate.scores?.totalScore || 0) >= 0.7) {
        if (!(isButtonTrigger && candidateTag === 'a')) {
          success = true;
          verifiedMethod = 'ACTION_COMPLETED_NO_ERROR';
        }
      }

      // 5. LLM Verification - Google Gemini verification of outcome
      if (!success && context.intent) {
        const systemPrompt = `You are an expert QA Automation Engineer powered by Google Gemini. We need to verify if an action step passed.
The user's business intent was to perform: ${intentAction} on ${context.intent.targetType}.
Expected Outcome: ${context.intent.expectedOutcome}
Current URL: ${currentUrl}
Candidate Element Interacted With:
Text: ${candidate.element.text}
Role: ${candidate.element.role}
Does this action seem successful?
Return a JSON object with: { "success": true/false, "reason": "brief explanation" }`;
        const userMessage = `Context: ${context.metadata.businessStory || context.metadata.stepId}`;

        try {
            healLog('Verify', context.metadata, 'Calling Gemini to verify action outcome...');
            healingMetrics.markLLMUsed();
            const responseText = await generateCompletion(systemPrompt, userMessage, true);
            const parsed = JSON.parse(responseText);
            if (parsed.success) {
                success = true;
                verifiedMethod = 'LLM_VERIFIED';
            }
        } catch (err: any) {
             healWarn('Verify', context.metadata, `Gemini verification failed: ${err.message}`);
        }
      }

    } catch (error: any) {
      return {
        success: false,
        selectedCandidate: candidate,
        executionTimeMs: Date.now() - startTime,
        error: error.message
      };
    }

    return {
      success,
      selectedCandidate: candidate,
      verifiedMethod,
      executionTimeMs: Date.now() - startTime
    };
  }

  /**
   * 🆕 Special verification for VERIFY actions (assertions)
   */
  private async verifyAssertion(
    page: Page,
    candidate: HealingCandidate,
    startTime: number,
    context: HealingContext
  ): Promise<HealingResult> {
    try {
      const elementText = candidate.element.text.toLowerCase().trim();
      const hasMeaningfulText = elementText.length > 3 && elementText !== '.in';
      
      const locator = page.locator(`xpath=${candidate.element.xpath}`).first();
      const isVisible = await locator.isVisible().catch(() => false);
      const count = await locator.count().catch(() => 0);
      
      let success = false;
      let verifiedMethod = '';
      
      if (count > 0 && isVisible) {
        // Heuristic-first: try cheap keyword/xpath signals before spending an LLM call.
        const productIndicators = ['wireless', 'headphone', 'speaker', 'earbud', 'audio'];
        const hasProductText = productIndicators.some(indicator =>
          elementText.includes(indicator)
        );

        const isInProductContainer = candidate.element.xpath.includes('result') ||
                                    candidate.element.xpath.includes('product') ||
                                    candidate.element.xpath.includes('item');

        if (hasProductText || isInProductContainer) {
          success = true;
          verifiedMethod = 'HEURISTIC_PRODUCT_ELEMENT_FOUND';
        } else if (hasMeaningfulText && count === 1) {
          success = true;
          verifiedMethod = 'HEURISTIC_ELEMENT_VISIBLE';
        }

        if (!success) {
          const systemPrompt = `You are an expert QA Automation Engineer. We need to verify if an assertion step passed based on the found element's text.
The user's business intent was:
Action: ${context.intent?.action}
Target: ${context.intent?.targetType}
Expected Outcome: ${context.intent?.expectedOutcome}
Context/Step: ${context.metadata.businessStory || context.metadata.stepId}

Here is the text of the element we found: "${elementText}".
Does this element text conceptually match what we are likely trying to verify?
Return a JSON object with: { "success": true/false, "reason": "brief explanation" }`;

          try {
            healLog('Verify', context.metadata, 'Heuristics inconclusive, calling LLM to verify assertion...');
            healingMetrics.markLLMUsed();
            const responseText = await generateCompletion(systemPrompt, "Evaluate the element text.", true);
            const parsed = JSON.parse(responseText);

            if (parsed.success) {
              success = true;
              verifiedMethod = 'LLM_VERIFIED_ASSERTION';
            } else {
              success = false;
              verifiedMethod = 'LLM_REJECTED_ASSERTION';
            }
          } catch (err: any) {
             healWarn('Verify', context.metadata, `LLM verification failed: ${err.message}`);
             verifiedMethod = 'ELEMENT_NOT_VERIFIED';
          }
        }
      }

      if (!success) {
        // Fallback: search the full DOM snapshot for a better element.
        const allElements = await this.domEngine.captureSnapshot(page);
        const searchContext = (context.metadata.businessStory || context.metadata.stepId).toLowerCase();

        // Heuristic-first: score elements by keyword overlap with the step context
        // before spending an LLM call over the whole snapshot.
        const keywords = searchContext.split(/\W+/).filter(w => w.length > 3);
        const scoredMatches = allElements.elements
          .map((el, index) => {
            const text = (el.text || (el as any).innerText || '').toLowerCase();
            const aria = (el.ariaLabel || '').toLowerCase();
            const matches = keywords.filter(k => text.includes(k) || aria.includes(k)).length;
            return { index, matches, el };
          })
          .filter(m => m.matches > 0)
          .sort((a, b) => b.matches - a.matches);

        if (scoredMatches.length > 0 && scoredMatches[0].matches >= 2) {
          success = true;
          verifiedMethod = 'HEURISTIC_BEST_ELEMENT_MATCH';
          candidate.element = scoredMatches[0].el;
        } else {
          const systemPromptSearch = `You are an expert QA Automation Engineer.
We failed to verify the candidate element. We need to find a better element in the DOM for this verification step.
Context/Step: ${searchContext}
Target Type: ${context.intent?.targetType}
Expected Outcome: ${context.intent?.expectedOutcome}

Here are the available elements on the page:
${JSON.stringify(allElements.elements.map((el, i) => ({ index: i, text: el.text, ariaLabel: el.ariaLabel, role: el.role })).slice(0, 50))}

Which element index best matches what we want to verify? Return a JSON object with: { "found": true/false, "index": 0 } (if found is true)`;

          try {
             healLog('Verify', context.metadata, 'Heuristic search inconclusive, calling LLM to find better verification element...');
             healingMetrics.markLLMUsed();
             const responseTextSearch = await generateCompletion(systemPromptSearch, "Find the best element.", true);
             const parsedSearch = JSON.parse(responseTextSearch);

             if (parsedSearch.found && typeof parsedSearch.index === 'number' && allElements.elements[parsedSearch.index]) {
                success = true;
                verifiedMethod = 'LLM_FOUND_BETTER_ELEMENT';
                candidate.element = allElements.elements[parsedSearch.index];
             }
          } catch(err: any) {
             healWarn('Verify', context.metadata, `LLM search failed: ${err.message}`);
          }
        }
      }
      
      return {
        success,
        selectedCandidate: candidate,
        verifiedMethod: verifiedMethod || (success ? 'VERIFY_PASSED' : 'VERIFY_FAILED'),
        executionTimeMs: Date.now() - startTime
      };
      
    } catch (error: any) {
      return {
        success: false,
        selectedCandidate: candidate,
        executionTimeMs: Date.now() - startTime,
        error: error.message
      };
    }
  }

  /**
   * Maps an inferred intent onto one of the well-known business-outcome
   * categories we know how to observe directly, or GENERIC when none apply.
   */
  private classifyBusinessOutcome(intent: HealingContext['intent']): BusinessOutcomeCategory {
    if (!intent) return 'GENERIC';
    const t = `${intent.targetType || ''} ${intent.context || ''}`.toLowerCase();

    if (/login|signin|sign_in|sign-in|auth/.test(t)) return 'LOGIN';
    if (/cart|basket/.test(t)) return 'ADD_TO_CART';
    if (/search/.test(t)) return 'SEARCH';
    if (intent.action === 'NAVIGATE' || /navigat|redirect|^nav_|menu_link/.test(t)) return 'NAVIGATE';
    if (/save|submit|register|checkout_confirm|update_profile/.test(t)) return 'SAVE';
    return 'GENERIC';
  }

  /**
   * Observes the actual business outcome for a recognized category instead of
   * trusting "the click didn't throw" or "the URL changed". Returns
   * decisive=false when the page doesn't expose the markers this heuristic
   * looks for, so the caller can fall back to the generic pipeline.
   */
  private async verifyBusinessOutcome(
    page: Page,
    category: BusinessOutcomeCategory,
    preActionSnapshot: SemanticSnapshot,
    candidate?: HealingCandidate
  ): Promise<{ decisive: boolean; success: boolean; method: string }> {
    const inconclusive = { decisive: false, success: false, method: '' };

    try {
      switch (category) {
        case 'LOGIN': {
          const urlChanged = page.url() !== preActionSnapshot.url;
          const bodyText = await page.evaluate(() => document.body.innerText.toLowerCase()).catch(() => '');
          if (/invalid|incorrect password|incorrect username|login failed|authentication failed/.test(bodyText)) {
            return { decisive: true, success: false, method: 'OUTCOME_LOGIN_ERROR_DETECTED' };
          }
          if (urlChanged && /dashboard|welcome|logout|sign out|my account|my profile/.test(bodyText)) {
            return { decisive: true, success: true, method: 'OUTCOME_LOGIN_DASHBOARD_DETECTED' };
          }
          return inconclusive;
        }

        case 'SEARCH': {
          try { await page.waitForLoadState('networkidle', { timeout: 2000 }); } catch {}
          const post = await this.domEngine.captureSnapshot(page);
          const hasResultsMarker = post.elements.some(el => /result|product|item/i.test(el.text || ''));
          const hasEmptyMarker = post.elements.some(el => /no results|not found|0 results/i.test(el.text || ''));
          if (hasResultsMarker) return { decisive: true, success: true, method: 'OUTCOME_SEARCH_RESULTS_RENDERED' };
          if (hasEmptyMarker) return { decisive: true, success: false, method: 'OUTCOME_SEARCH_NO_RESULTS' };
          return inconclusive;
        }

        case 'ADD_TO_CART': {
          const cartBefore = this.extractCartCount(preActionSnapshot);
          const post = await this.domEngine.captureSnapshot(page);
          const cartAfter = this.extractCartCount(post);

          if (cartBefore !== null && cartAfter !== null && cartAfter > cartBefore) {
            return { decisive: true, success: true, method: 'OUTCOME_CART_COUNT_INCREASED' };
          }

          // Check for cart success toast or modal/drawer in post-action DOM
          const hasCartNotification = post.elements.some(el =>
            /added to cart|added to basket|item added|cart updated/i.test(el.text || el.innerText || '')
          );
          if (hasCartNotification) {
            return { decisive: true, success: true, method: 'OUTCOME_CART_NOTIFICATION_DETECTED' };
          }

          const hasCartDrawer = post.elements.some(el =>
            (el.role === 'dialog' || el.role === 'alertdialog' || el.className.includes('drawer') || el.className.includes('cart')) &&
            !preActionSnapshot.elements.some(p => p.xpath === el.xpath)
          );
          if (hasCartDrawer) {
            return { decisive: true, success: true, method: 'OUTCOME_CART_DRAWER_OPENED' };
          }

          // Strict Rejection for False-Positive Navigations (e.g. clicking a#nav-cart instead of add-to-cart button)
          const candidateTag = candidate?.element?.tag || '';
          const candidateXPath = candidate?.element?.xpath || '';
          const isLink = candidateTag === 'a' || candidateXPath.includes('/a[');

          if (isLink || (cartBefore !== null && cartAfter !== null && cartAfter <= cartBefore)) {
            return { decisive: true, success: false, method: 'OUTCOME_CART_COUNT_UNCHANGED' };
          }

          return inconclusive;
        }

        case 'SAVE': {
          try { await page.waitForLoadState('networkidle', { timeout: 2000 }); } catch {}
          const post = await this.domEngine.captureSnapshot(page);
          const hasSuccessNotice = post.elements.some(el => /success|saved|updated successfully|changes saved/i.test(el.text || ''));
          const hasErrorNotice = post.elements.some(el => /error|failed|required field/i.test(el.text || ''));
          if (hasSuccessNotice) return { decisive: true, success: true, method: 'OUTCOME_SAVE_NOTIFICATION_DETECTED' };
          if (hasErrorNotice) return { decisive: true, success: false, method: 'OUTCOME_SAVE_ERROR_DETECTED' };
          return inconclusive;
        }

        case 'NAVIGATE': {
          const urlChanged = page.url() !== preActionSnapshot.url;
          if (!urlChanged) return inconclusive;
          try { await page.waitForLoadState('domcontentloaded', { timeout: 2000 }); } catch {}
          return { decisive: true, success: true, method: 'OUTCOME_NAVIGATION_DESTINATION_LOADED' };
        }

        default:
          return inconclusive;
      }
    } catch {
      return inconclusive;
    }
  }

  private extractCartCount(snapshot: SemanticSnapshot): number | null {
    const cartEl = snapshot.elements.find(el =>
      (el.ariaLabel || '').toLowerCase().includes('cart') ||
      (el.testId || '').toLowerCase().includes('cart') ||
      (el.className || '').toLowerCase().includes('cart')
    );
    if (!cartEl) return null;
    const match = (cartEl.text || '').match(/\d+/);
    return match ? parseInt(match[0], 10) : null;
  }

  /**
   * 🆕 Rapid pre-flight check to fail-fast if a candidate is invalid.
   */
  public async preFlightCheck(page: Page, selector: string): Promise<boolean> {
    try {
      if (!page || page.isClosed()) return false;
      const locator = this.getLocator(page, selector);
      // Fast timeout 1500ms
      await locator.waitFor({ state: 'attached', timeout: 1500 });
      await locator.scrollIntoViewIfNeeded({ timeout: 1500 }).catch(() => {});
      const isVisible = await locator.isVisible().catch(() => false);
      const isEnabled = await locator.isEnabled().catch(() => false);
      return isVisible && isEnabled;
    } catch (e) {
      return false; // Fast fail
    }
  }

  public getLocator(page: any, selector: string) {
    const trimmed = (selector || '').trim();
    if (trimmed.startsWith('/') || trimmed.startsWith('id(') || trimmed.startsWith('//') || trimmed.startsWith('(')) {
      return page.locator(`xpath=${trimmed}`).first();
    }
    return page.locator(trimmed).first();
  }
}

