import { healLog } from './logger';

export type ResolutionSource =
  | 'execution-recovery'
  | 'historical-exact'
  | 'historical-similar'
  | 'heuristic-ranked'
  | 'llm'
  | 'none';

/**
 * Process-lifetime counters for the healing pipeline (one Playwright spec
 * process = one instance, mirroring HealingPipeline's own singleton scope).
 * Sequential by construction - heal() is always awaited end-to-end, so a
 * single "current attempt" flag for LLM usage is safe without extra plumbing.
 */
class HealingMetricsTracker {
  private totalAttempts = 0;
  private heuristicSuccesses = 0;
  private historicalHits = 0;
  private fingerprintReuses = 0;
  private workflowPatternHits = 0;
  private llmEscalations = 0;
  private outcomeValidationDecisive = 0;
  private outcomeValidationSuccesses = 0;
  private llmUsedThisAttempt = false;

  public beginAttempt(): void {
    this.totalAttempts++;
    this.llmUsedThisAttempt = false;
  }

  public markLLMUsed(): void {
    this.llmUsedThisAttempt = true;
  }

  public recordWorkflowPatternHit(): void {
    this.workflowPatternHits++;
  }

  public recordOutcomeValidation(decisive: boolean, success: boolean): void {
    if (!decisive) return;
    this.outcomeValidationDecisive++;
    if (success) this.outcomeValidationSuccesses++;
  }

  public recordSource(source: ResolutionSource): void {
    if (source === 'execution-recovery' || source === 'heuristic-ranked') this.heuristicSuccesses++;
    if (source === 'historical-exact' || source === 'historical-similar') this.historicalHits++;
    if (source === 'historical-similar') this.fingerprintReuses++;
  }

  /** Call once per attempt, after recordSource(). Logs the running distribution snapshot. */
  public endAttempt(runId: string): void {
    if (this.llmUsedThisAttempt) this.llmEscalations++;
    this.logSnapshot(runId);
  }

  private rate(n: number): number {
    return this.totalAttempts === 0 ? 0 : Math.round((n / this.totalAttempts) * 1000) / 10;
  }

  public snapshot() {
    return {
      totalAttempts: this.totalAttempts,
      heuristicSuccessRatePct: this.rate(this.heuristicSuccesses),
      historicalCacheHitRatePct: this.rate(this.historicalHits),
      workflowPatternHitRatePct: this.rate(this.workflowPatternHits),
      fingerprintReuseRatePct: this.rate(this.fingerprintReuses),
      llmEscalationRatePct: this.rate(this.llmEscalations),
      outcomeValidationSuccessRatePct: this.outcomeValidationDecisive === 0
        ? 0
        : Math.round((this.outcomeValidationSuccesses / this.outcomeValidationDecisive) * 1000) / 10
    };
  }

  private logSnapshot(runId: string): void {
    healLog('Metrics', { runId }, 'Healing distribution snapshot', this.snapshot());
  }
}

export const healingMetrics = new HealingMetricsTracker();
