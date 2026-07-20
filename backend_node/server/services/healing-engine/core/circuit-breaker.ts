import { healWarn } from './logger';

const MAX_ATTEMPTS = Number(process.env.HEALING_MAX_ATTEMPTS || 15);
const MAX_CONSECUTIVE_FAILURES = Number(process.env.HEALING_MAX_CONSECUTIVE_FAILURES || 5);
const MAX_TOTAL_TIME_MS = Number(process.env.HEALING_MAX_TOTAL_TIME_MS || 120000);

/**
 * Tracks healing attempts for the lifetime of a single pipeline instance (one Playwright
 * spec process = one run) and trips once a run is clearly degenerate, so a flaky test
 * can't burn unbounded LLM calls/time on repeated futile healing.
 */
export class HealingCircuitBreaker {
  private totalAttempts = 0;
  private consecutiveFailures = 0;
  private totalTimeMs = 0;
  private tripped = false;
  private tripReason = '';

  public checkOpen(runId: string): string | null {
    if (this.tripped) return this.tripReason;

    if (this.totalAttempts >= MAX_ATTEMPTS) {
      this.trip(`max attempts exceeded (${this.totalAttempts}/${MAX_ATTEMPTS})`, runId);
      return this.tripReason;
    }
    if (this.consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) {
      this.trip(`too many consecutive failures (${this.consecutiveFailures}/${MAX_CONSECUTIVE_FAILURES})`, runId);
      return this.tripReason;
    }
    if (this.totalTimeMs >= MAX_TOTAL_TIME_MS) {
      this.trip(`cumulative healing time budget exceeded (${this.totalTimeMs}ms/${MAX_TOTAL_TIME_MS}ms)`, runId);
      return this.tripReason;
    }
    return null;
  }

  public recordAttempt(success: boolean, elapsedMs: number): void {
    this.totalAttempts++;
    this.totalTimeMs += elapsedMs;
    this.consecutiveFailures = success ? 0 : this.consecutiveFailures + 1;
  }

  private trip(reason: string, runId: string): void {
    this.tripped = true;
    this.tripReason = reason;
    healWarn('CircuitBreaker', { runId }, `Circuit opened: ${reason}. Further healing attempts will fail fast.`);
  }
}
