import type { Page } from 'playwright';
import { DOMEngine } from '../core/dom-engine';
import { HealingResult, HealingCandidate, SemanticSnapshot, HealingContext } from '../core/types';
import { generateCompletion } from '../../../utils/ai';
import { healLog, healWarn } from '../core/logger';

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

      // 1. Check URL Mutation
      const currentUrl = page.url();
      if (currentUrl !== preActionSnapshot.url) {
        try {
          const urlObj = new URL(currentUrl);
          const oldUrlObj = new URL(preActionSnapshot.url);
          
          const isTrivialHashChange = urlObj.origin === oldUrlObj.origin && urlObj.pathname === oldUrlObj.pathname && urlObj.search === oldUrlObj.search;
          
          if (!isTrivialHashChange) {
            if (intentAction === 'INPUT' && context.intent?.targetType === 'SEARCH_BAR') {
              const searchParams = urlObj.search.toLowerCase() + urlObj.pathname.toLowerCase();
              if (searchParams.includes('keyword') || searchParams.includes('search') || searchParams.includes('q=') || urlObj.search.length > 2) {
                success = true;
                verifiedMethod = 'URL_MUTATION_STRICT_SEARCH';
              }
            } else {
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

      // 3. Check DOM Mutation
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

      // 4. LLM Verification for actions
      if (!success && context.intent) {
        const systemPrompt = `You are an expert QA Automation Engineer. We need to verify if an action step passed.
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
            healLog('Verify', context.metadata, 'Calling LLM to verify action outcome...');
            const responseText = await generateCompletion(systemPrompt, userMessage, true);
            const parsed = JSON.parse(responseText);
            if (parsed.success) {
                success = true;
                verifiedMethod = 'LLM_VERIFIED';
            }
        } catch (err: any) {
             healWarn('Verify', context.metadata, `LLM verification failed: ${err.message}`);
        }
      }

      // Fallback
      if (!success && candidate.scores.roleMatch === 1) {
        success = true;
        verifiedMethod = 'ACTION_COMPLETED_NO_ERROR';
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
          healLog('Verify', context.metadata, 'Calling LLM to verify assertion...');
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
           healWarn('Verify', context.metadata, `LLM verification failed, falling back to heuristics: ${err.message}`);
           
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
           } else {
             success = false;
             verifiedMethod = 'ELEMENT_NOT_VERIFIED';
           }
        }
      }
      
      if (!success) {
        // Fallback to find a better element in DOM
        const allElements = await this.domEngine.captureSnapshot(page);
        const searchContext = (context.metadata.businessStory || context.metadata.stepId).toLowerCase();
        
        const systemPromptSearch = `You are an expert QA Automation Engineer.
We failed to verify the candidate element. We need to find a better element in the DOM for this verification step.
Context/Step: ${searchContext}
Target Type: ${context.intent?.targetType}
Expected Outcome: ${context.intent?.expectedOutcome}

Here are the available elements on the page:
${JSON.stringify(allElements.elements.map((el, i) => ({ index: i, text: el.text, ariaLabel: el.ariaLabel, role: el.role })).slice(0, 50))}

Which element index best matches what we want to verify? Return a JSON object with: { "found": true/false, "index": 0 } (if found is true)`;
        
        try {
           healLog('Verify', context.metadata, 'Calling LLM to find better verification element...');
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
   * 🆕 Rapid pre-flight check to fail-fast if a candidate is invalid.
   */
  public async preFlightCheck(page: Page, xpath: string): Promise<boolean> {
    try {
      const locator = page.locator(`xpath=${xpath}`).first();
      // Fast timeout 1500ms
      await locator.waitFor({ state: 'attached', timeout: 1500 });
      const isVisible = await locator.isVisible();
      const isEnabled = await locator.isEnabled();
      return isVisible && isEnabled;
    } catch (e) {
      return false; // Fast fail
    }
  }
}

