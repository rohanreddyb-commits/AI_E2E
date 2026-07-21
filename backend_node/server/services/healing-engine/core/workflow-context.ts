import { BusinessIntent, ElementSnapshot } from './types';

export type WorkflowIntent =
  | 'LOGIN_FLOW'
  | 'PRODUCT_SELECTION'
  | 'SEARCH_FLOW'
  | 'CHECKOUT_FLOW'
  | 'FORM_SUBMISSION'
  | 'GENERIC';

/**
 * Infers the higher-level business workflow a step belongs to from the
 * sequence of steps that led up to it, e.g.:
 *   "Enter Username" -> "Enter Password" -> "Click Login"   => LOGIN_FLOW
 *   "Search Product" -> "Click Product"                     => PRODUCT_SELECTION
 * Pure keyword heuristics over step descriptions/intent - no LLM involved.
 * Used to bias candidate ranking toward elements that fit the surrounding
 * workflow, not just the single failed step in isolation.
 */
export class WorkflowContextEngine {
  public inferWorkflowIntent(previousSteps: string[], currentIntent: BusinessIntent, currentStepText?: string): WorkflowIntent {
    const window = [...previousSteps.slice(-4), currentStepText || '', currentIntent.targetType, currentIntent.context]
      .join(' ')
      .toLowerCase();

    const hasUsername = /username|email/.test(window);
    const hasPassword = /password/.test(window);
    const hasLoginAction = /login|sign in|signin/.test(window);
    if (hasPassword && (hasUsername || hasLoginAction)) return 'LOGIN_FLOW';

    const hasSearch = /search/.test(window);
    const hasProduct = /product|item|result/.test(window);
    if (hasSearch && hasProduct) return 'PRODUCT_SELECTION';
    if (hasSearch) return 'SEARCH_FLOW';

    if (/cart|checkout|payment|billing/.test(window)) return 'CHECKOUT_FLOW';
    if (/submit|save|register|signup/.test(window)) return 'FORM_SUBMISSION';

    return 'GENERIC';
  }

  /** How well a DOM candidate fits the expected next step of the given workflow (0..1). */
  public scoreCandidate(
    element: Pick<ElementSnapshot, 'text' | 'ariaLabel' | 'testId' | 'type'>,
    workflow: WorkflowIntent
  ): number {
    const text = `${element.text || ''} ${element.ariaLabel || ''} ${element.testId || ''}`.toLowerCase();

    switch (workflow) {
      case 'LOGIN_FLOW':
        if (/login|sign in|password|username|email/.test(text)) return 1;
        return element.type === 'password' || element.type === 'email' ? 0.8 : 0.2;
      case 'PRODUCT_SELECTION':
        return /product|item|buy|view|details/.test(text) ? 1 : 0.3;
      case 'SEARCH_FLOW':
        return /search|find|query/.test(text) ? 1 : 0.3;
      case 'CHECKOUT_FLOW':
        return /cart|checkout|pay|order|confirm/.test(text) ? 1 : 0.3;
      case 'FORM_SUBMISSION':
        return /submit|save|register|confirm|continue/.test(text) ? 1 : 0.3;
      default:
        return 0.5;
    }
  }
}
