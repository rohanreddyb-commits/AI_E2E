import { BusinessIntent, ExecutionMetadata, ActionType } from './types';
import { generateCompletion } from '../../../utils/ai';
import { healLog, healWarn } from './logger';

export class IntentEngine {
  /**
   * Analyzes the execution context and determines the business intent.
   * This is heavily decoupled from DOM selectors.
   */
  public async determineIntent(
    metadata: ExecutionMetadata,
    failedSelector: string,
    action: string, // e.g., 'click', 'fill'
    actionValue?: string
  ): Promise<BusinessIntent> {
    const mappedAction = this.mapActionType(action);
    let targetType = 'INTERACTIVE_ELEMENT';
    let expectedOutcome = `Successfully perform ${mappedAction} on target element.`;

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

      healLog('Intent', metadata, 'Calling LLM to infer intent...');
      const responseText = await generateCompletion(systemPrompt, userMessage, true);
      const parsed = JSON.parse(responseText);
      if (parsed.targetType) targetType = parsed.targetType;
      if (parsed.expectedOutcome) expectedOutcome = parsed.expectedOutcome;
    } catch (err: any) {
      healWarn('Intent', metadata, `LLM intent inference failed, falling back to heuristics: ${err.message}`);
      targetType = this.inferTargetTypeFromContext(failedSelector, metadata);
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
    // Basic heuristic inference; ideally an LLM decides this.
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
