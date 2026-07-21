import { BusinessIntent, ExecutionMetadata, ActionType } from './types';
import { generateCompletion } from '../../../utils/ai';
import { healLog, healWarn } from './logger';
import { healingMetrics } from './healing-metrics';

export interface WorkflowIntentHint {
  targetType: string;
  confidence: number;
}

export class IntentEngine {
  /**
   * Analyzes the execution context and determines the business intent.
   * Resolution order: workflow memory (if confident) -> keyword heuristic ->
   * LLM only when both of those are inconclusive.
   */
  public async determineIntent(
    metadata: ExecutionMetadata,
    failedSelector: string,
    action: string, // e.g., 'click', 'fill'
    actionValue?: string,
    workflowHint?: WorkflowIntentHint
  ): Promise<BusinessIntent> {
    const mappedAction = this.mapActionType(action);
    let expectedOutcome = `Successfully perform ${mappedAction} on target element.`;

    if (workflowHint) {
      healLog('Intent', metadata, `Workflow memory supplied intent target "${workflowHint.targetType}" (confidence=${workflowHint.confidence.toFixed(2)}) - skipping heuristic and LLM inference.`);
      return {
        action: mappedAction,
        targetType: workflowHint.targetType,
        context: metadata.businessStory || 'General interaction',
        expectedOutcome,
        originalText: actionValue
      };
    }

    // Heuristic-first: try the cheap keyword-based inference before spending an LLM call.
    let targetType = this.inferTargetTypeFromContext(failedSelector, metadata);

    if (targetType === 'INTERACTIVE_ELEMENT') {
      // Heuristic was inconclusive (no keyword match) - fall through to the LLM as a second opinion.
      try {
        const systemPrompt = `You are an expert QA Automation Engineer.
A Playwright test step just failed. We need to infer the business intent to heal the selector.

Analyze the context and return a JSON object with:
{
  "targetType": "A specific semantic noun describing the target (e.g. 'SEARCH_BAR', 'CHECKOUT_BUTTON', 'USER_PROFILE_LINK', 'EMAIL_INPUT'). Do not use generic terms like 'INTERACTIVE_ELEMENT' unless absolutely necessary.",
  "expectedOutcome": "A brief sentence describing what is expected to happen when this action succeeds."
}`;
        const userMessage = `Action Attempted: ${mappedAction}
Original Value Provided: ${actionValue || 'none'}
Failed Selector: ${failedSelector}
Test Context / Step Description: ${metadata.stepId}
Overall Business Story: ${metadata.businessStory || 'none'}`;

        healLog('Intent', metadata, 'Heuristic inference inconclusive, calling LLM to infer intent...');
        healingMetrics.markLLMUsed();
        const responseText = await generateCompletion(systemPrompt, userMessage, true);
        const parsed = JSON.parse(responseText);
        if (parsed.targetType) targetType = parsed.targetType;
        if (parsed.expectedOutcome) expectedOutcome = parsed.expectedOutcome;
      } catch (err: any) {
        healWarn('Intent', metadata, `LLM intent inference failed, keeping heuristic fallback: ${err.message}`);
      }
    } else {
      healLog('Intent', metadata, `Heuristic inferred intent target: ${targetType} (skipping LLM)`);
    }

    const intent: BusinessIntent = {
      action: mappedAction,
      targetType,
      context: metadata.businessStory || 'General interaction',
      expectedOutcome,
      originalText: actionValue
    };

    return intent;
  }

  private mapActionType(action: string): ActionType {
    const lower = action.toLowerCase();
    if (lower.includes('click')) return 'CLICK';
    if (lower.includes('fill') || lower.includes('type') || lower.includes('input')) return 'INPUT';
    if (lower.includes('hover')) return 'HOVER';
    if (lower.includes('select')) return 'SELECT';
    if (lower.includes('verify') || lower.includes('expect')) return 'VERIFY';
    if (lower.includes('goto') || lower.includes('navigate')) return 'NAVIGATE';
    return 'UNKNOWN';
  }

  private inferTargetTypeFromContext(failedSelector: string, metadata: ExecutionMetadata): string {
    // Primary, non-LLM inference path - the LLM is only consulted when this is inconclusive.
    const lowerSelector = failedSelector.toLowerCase();
    if (lowerSelector.includes('search')) return 'SEARCH_INPUT';
    if (lowerSelector.includes('login') || lowerSelector.includes('signin')) return 'AUTHENTICATION_ACTION';
    if (lowerSelector.includes('cart') || lowerSelector.includes('basket')) return 'CART_ACTION';
    if (lowerSelector.includes('submit') || lowerSelector.includes('btn') || lowerSelector.includes('button')) return 'SUBMIT_ACTION';

    // Fallback context from the step
    if (metadata.stepId.toLowerCase().includes('search')) return 'SEARCH_INPUT';

    return 'INTERACTIVE_ELEMENT';
  }
}
