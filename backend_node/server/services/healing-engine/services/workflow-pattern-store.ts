import { healWarn } from '../core/logger';
import { WorkflowIntent } from '../core/workflow-context';

export interface WorkflowMemoryMatch {
  workflowIntent: WorkflowIntent;
  targetTypeHint: string;
  confidence: number;
}

const CONFIDENCE_THRESHOLD = 0.7;

// Bridges a recognized workflow (e.g. "Search Product -> Select Product -> Add To Cart")
// to the semantic target type IntentEngine would otherwise have to ask the LLM to name.
const WORKFLOW_TARGET_HINTS: Record<WorkflowIntent, string> = {
  LOGIN_FLOW: 'AUTHENTICATION_ACTION',
  PRODUCT_SELECTION: 'PRODUCT_LINK',
  SEARCH_FLOW: 'SEARCH_INPUT',
  CHECKOUT_FLOW: 'CART_ACTION',
  FORM_SUBMISSION: 'SUBMIT_ACTION',
  GENERIC: 'INTERACTIVE_ELEMENT'
};

/**
 * Looks up whether this exact step sequence has been observed before with
 * high enough confidence to infer the current step's intent directly from
 * workflow memory - avoiding the LLM intent-inference call in intent-engine.ts
 * entirely when it hits.
 */
export class WorkflowPatternStore {
  public async findConfidentMatch(
    projectId: string,
    previousSteps: string[],
    currentStepId: string
  ): Promise<WorkflowMemoryMatch | null> {
    try {
      const { default: db } = await import('../../../db/postgres');
      const stepSequence = [...previousSteps.slice(-4), currentStepId].join(' -> ');

      const row = await db.prepare(`
        SELECT workflow_intent, confidence_score FROM workflow_patterns
        WHERE project_id = ? AND step_sequence = ? AND confidence_score >= ?
        ORDER BY confidence_score DESC, observed_count DESC
        LIMIT 1
      `).get(projectId, stepSequence, CONFIDENCE_THRESHOLD) as any;

      if (!row) return null;

      const workflowIntent = row.workflow_intent as WorkflowIntent;
      return {
        workflowIntent,
        targetTypeHint: WORKFLOW_TARGET_HINTS[workflowIntent] || 'INTERACTIVE_ELEMENT',
        confidence: row.confidence_score
      };
    } catch (err: any) {
      healWarn('Cache', {}, `Workflow pattern lookup failed: ${err.message}`);
      return null;
    }
  }
}
