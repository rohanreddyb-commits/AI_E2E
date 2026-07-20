import { HealingResult, HealingContext } from '../core/types';
import { healLog, healWarn } from '../core/logger';

const RECORD_CALLBACK_TIMEOUT_MS = 3000;

export class LearningEngine {
  /**
   * Records a healing attempt (success or failure) to improve future executions.
   */
  public async recordAttempt(context: HealingContext, result: HealingResult): Promise<void> {
    // In a production system, this would write to a Database (e.g., PostgreSQL for telemetry)
    // and a Vector Database (e.g., Pinecone, pgvector) for embedding updates.

    const logEntry = {
      timestamp: new Date().toISOString(),
      projectId: context.metadata.projectId,
      runId: context.metadata.runId,
      stepId: context.metadata.stepId,
      intentAction: context.intent?.action,
      intentTarget: context.intent?.targetType,
      originalSelector: context.failedSelector,
      healedSelector: result.selectedCandidate?.element.cssPath || null,
      healedXPath: result.selectedCandidate?.element.xpath || null,
      success: result.success,
      verificationMethod: result.verifiedMethod,
      executionTimeMs: result.executionTimeMs,
      confidence: result.selectedCandidate?.confidence || 0,
      error: result.error
    };

    healLog('Learning', context.metadata, 'Recorded Healing Attempt:', logEntry);

    // Send to backend API to update the database
    if (result.success && result.selectedCandidate && context.metadata.runId !== 'local') {
      try {
        const port = process.env.PORT || 8000;
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), RECORD_CALLBACK_TIMEOUT_MS);
        try {
          await fetch(`http://localhost:${port}/api/run/${context.metadata.runId}/heal/verify`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              stepId: context.metadata.stepId,
              testCaseId: context.metadata.testCaseId,
              originalSelector: context.failedSelector,
              healedSelector: result.selectedCandidate.element.cssPath || result.selectedCandidate.element.xpath,
              success: true,
              explanation: `LLM identified new selector: ${result.selectedCandidate.element.tag}`,
              confidenceScore: result.selectedCandidate.confidence,
              healingMethod: 'llm_semantic'
            })
          });
        } finally {
          clearTimeout(timeout);
        }
      } catch (err: any) {
        healWarn('Learning', context.metadata, `Failed to notify backend: ${err.message}`);
      }
    }

    if (result.success && result.selectedCandidate) {
      await this.updateWeights(context, result);
    }
  }

  private async updateWeights(context: HealingContext, result: HealingResult): Promise<void> {
    // Abstract logic to adjust ranking weights or cache successful mappings
    // This allows the system to bypass LLM calls for identical future failures.
    healLog('Learning', context.metadata, `Updating memory weights for successful target: ${result.selectedCandidate?.element.tag}`);
  }
}
