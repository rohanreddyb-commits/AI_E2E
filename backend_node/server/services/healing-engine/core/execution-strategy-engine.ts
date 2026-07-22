import type { Locator } from 'playwright';
import { ActionType } from './types';

export type ExecutionStrategy =
  | 'STANDARD'
  | 'FORCE_CLICK'
  | 'SCROLL_THEN_CLICK'
  | 'HOVER_THEN_CLICK'
  | 'RETRY_AFTER_WAIT'
  | 'FOCUS_THEN_FILL';

export interface StrategyOutcome {
  success: boolean;
  strategy: ExecutionStrategy | null;
  error?: string;
}

const TIMEOUT_MS = 5000;

/**
 * Many "broken selector" failures are actually interaction issues - the
 * element is off-screen, mid-animation, or needs focus/hover first - not a
 * locator that needs healing at all. This retries the SAME locator with a
 * handful of alternate interaction strategies before anything escalates to
 * selector generation or the LLM.
 */
export class ExecutionStrategyEngine {
  public async executeWithRecovery(locator: Locator, action: ActionType, value?: string): Promise<StrategyOutcome> {
    let lastError: string | undefined;

    for (const strategy of this.strategiesFor(action)) {
      try {
        await this.run(locator, action, strategy, value);
        return { success: true, strategy };
      } catch (err: any) {
        lastError = err.message;
      }
    }
    return { success: false, strategy: null, error: lastError };
  }

  private strategiesFor(action: ActionType): ExecutionStrategy[] {
    switch (action) {
      case 'INPUT':
        return ['SCROLL_THEN_CLICK', 'STANDARD', 'FOCUS_THEN_FILL', 'RETRY_AFTER_WAIT'];
      case 'SELECT':
        return ['SCROLL_THEN_CLICK', 'STANDARD', 'RETRY_AFTER_WAIT'];
      case 'HOVER':
        return ['SCROLL_THEN_CLICK', 'STANDARD', 'RETRY_AFTER_WAIT'];
      default: // CLICK and anything clickable
        return ['SCROLL_THEN_CLICK', 'STANDARD', 'HOVER_THEN_CLICK', 'FORCE_CLICK', 'RETRY_AFTER_WAIT'];
    }
  }

  private async run(locator: Locator, action: ActionType, strategy: ExecutionStrategy, value?: string): Promise<void> {
    switch (strategy) {
      case 'STANDARD':
        return this.dispatch(locator, action, value, false);
      case 'SCROLL_THEN_CLICK':
        await locator.scrollIntoViewIfNeeded({ timeout: TIMEOUT_MS });
        await locator.waitFor({ state: 'visible', timeout: TIMEOUT_MS });
        return this.dispatch(locator, action, value, false);
      case 'HOVER_THEN_CLICK':
        await locator.hover({ timeout: TIMEOUT_MS }).catch(() => {});
        return this.dispatch(locator, action, value, false);
      case 'FORCE_CLICK':
        return this.dispatch(locator, action, value, true);
      case 'RETRY_AFTER_WAIT':
        await locator.waitFor({ state: 'visible', timeout: TIMEOUT_MS }).catch(() => {});
        await new Promise(resolve => setTimeout(resolve, 300));
        return this.dispatch(locator, action, value, false);
      case 'FOCUS_THEN_FILL':
        await locator.focus({ timeout: TIMEOUT_MS }).catch(() => {});
        return this.dispatch(locator, action, value, false);
    }
  }

  private async dispatch(locator: Locator, action: ActionType, value: string | undefined, force: boolean): Promise<void> {
    switch (action) {
      case 'CLICK':
        await locator.click({ timeout: TIMEOUT_MS, force });
        return;
      case 'INPUT':
        await locator.fill(value || '', { timeout: TIMEOUT_MS, force });
        return;
      case 'HOVER':
        await locator.hover({ timeout: TIMEOUT_MS, force });
        return;
      case 'SELECT':
        await locator.selectOption(value || '', { timeout: TIMEOUT_MS });
        return;
      default:
        await locator.click({ timeout: TIMEOUT_MS, force });
    }
  }
}

export const executionStrategyEngine = new ExecutionStrategyEngine();
