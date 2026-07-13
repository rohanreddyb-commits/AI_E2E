import { HealingResult, HealingContext } from '../core/types';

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

    console.log(`[LearningEngine] Recorded Healing Attempt:`, JSON.stringify(logEntry, null, 2));

    // Send to backend API to update the database
    if (result.success && result.selectedCandidate && context.metadata.runId !== 'local') {
      try {
        const port = process.env.PORT || 8000;
        await fetch(`http://localhost:${port}/api/run/${context.metadata.runId}/heal/verify`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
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
      } catch (err: any) {
        console.error('[LearningEngine] Failed to notify backend:', err.message);
      }
    }

    if (result.success && result.selectedCandidate) {
      await this.updateWeights(context, result);
    }
  }

  private async updateWeights(context: HealingContext, result: HealingResult): Promise<void> {
    // Abstract logic to adjust ranking weights or cache successful mappings
    // This allows the system to bypass LLM calls for identical future failures.
    console.log(`[LearningEngine] Updating memory weights for successful target: ${result.selectedCandidate?.element.tag}`);
  }
}
