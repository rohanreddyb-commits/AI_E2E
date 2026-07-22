import { HealingResult, HealingContext } from '../core/types';
import { healLog, healWarn } from '../core/logger';
import db from '../../../db/sqlite';
import { broadcastScratchpadToWebSocket } from '../../../ws/liveLog';

const RECORD_CALLBACK_TIMEOUT_MS = 3000;

export class LearningEngine {
  /**
   * Records a healing attempt (success or failure) to improve future executions.
   */
  public async recordAttempt(context: HealingContext, result: HealingResult): Promise<void> {
    // Writes telemetry to local SQLite database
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
      error: result.error,
      scratchpad: context.scratchpad || null
    };

    healLog('Learning', context.metadata, 'Recorded Healing Attempt:', logEntry);

    if (context.scratchpad && context.metadata.runId && context.metadata.runId !== 'local') {
      try {
        broadcastScratchpadToWebSocket(context.metadata.runId, context.scratchpad);
      } catch {}
    }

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
              explanation: `Healed via ${result.verifiedMethod}: ${result.selectedCandidate.element.tag}`,
              confidenceScore: result.selectedCandidate.confidence,
              healingMethod: result.verifiedMethod?.startsWith('LLM') ? 'llm_semantic' : 'heuristic',
              fingerprintHash: context.fingerprint?.hash,
              intentTargetType: context.intent?.targetType,
              workflowIntent: context.workflowIntent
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

    await this.persistFingerprintAndWorkflow(context, result);
  }

  private async updateWeights(context: HealingContext, result: HealingResult): Promise<void> {
    // Abstract logic to adjust ranking weights or cache successful mappings
    // This allows the system to bypass LLM calls for identical future failures.
    healLog('Learning', context.metadata, `Updating memory weights for successful target: ${result.selectedCandidate?.element.tag}`);
  }

  /**
   * Persists the page fingerprint seen this attempt and, on success, reinforces
   * the observed workflow pattern's confidence score - both feed future ranking
   * (CandidateRanker's workflow score, HistoricalHealingStore's fingerprint match)
   * without needing an LLM to re-derive them each time.
   */
  private async persistFingerprintAndWorkflow(context: HealingContext, result: HealingResult): Promise<void> {
    if (!context.fingerprint) return;

    try {
      const run = await db.prepare('SELECT project_id FROM runs WHERE id = ?').get(context.metadata.runId) as any;
      const projectId = run?.project_id;
      if (!projectId) return;

      const existingFp = await db.prepare('SELECT hash FROM page_fingerprints WHERE hash = ?').get(context.fingerprint.hash) as any;
      if (existingFp) {
        await db.prepare(`
          UPDATE page_fingerprints SET seen_count = seen_count + 1, updated_at = CURRENT_TIMESTAMP WHERE hash = ?
        `).run(context.fingerprint.hash);
      } else {
        await db.prepare(`
          INSERT INTO page_fingerprints (hash, project_id, url_pattern, title, signature_json, seen_count)
          VALUES (?, ?, ?, ?, ?, 1)
        `).run(
          context.fingerprint.hash,
          projectId,
          context.fingerprint.urlPattern,
          context.fingerprint.title,
          JSON.stringify(context.fingerprint)
        );
      }

      if (context.workflowIntent && context.workflowIntent !== 'GENERIC') {
        const stepSequence = [...context.metadata.previousSteps.slice(-4), context.metadata.stepId].join(' -> ');
        const existingPattern = await db.prepare(`
          SELECT id, confidence_score, observed_count FROM workflow_patterns
          WHERE project_id = ? AND workflow_intent = ? AND step_sequence = ?
        `).get(projectId, context.workflowIntent, stepSequence) as any;

        // Confidence nudges toward 1 on success and toward 0 on failure, weighted by prior observations
        // (an exponential-moving-average, so a single outlier can't swing a well-established pattern).
        if (existingPattern) {
          const alpha = 1 / Math.min(10, existingPattern.observed_count + 1);
          const target = result.success ? 1 : 0;
          const newConfidence = existingPattern.confidence_score + alpha * (target - existingPattern.confidence_score);
          await db.prepare(`
            UPDATE workflow_patterns
            SET observed_count = observed_count + 1, confidence_score = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `).run(newConfidence, existingPattern.id);
        } else {
          const { nanoid } = await import('nanoid');
          await db.prepare(`
            INSERT INTO workflow_patterns (id, project_id, workflow_intent, step_sequence, confidence_score, observed_count)
            VALUES (?, ?, ?, ?, ?, 1)
          `).run(nanoid(), projectId, context.workflowIntent, stepSequence, result.success ? 0.7 : 0.3);
        }
      }
    } catch (err: any) {
      healWarn('Learning', context.metadata, `Failed to persist fingerprint/workflow pattern: ${err.message}`);
    }
  }
}
