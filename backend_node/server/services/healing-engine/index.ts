import type { HealingPipeline as HealingPipelineType } from './pipeline/healing-pipeline';
import { ExecutionMetadata, ActionType } from './core/types';
import { executionStrategyEngine } from './core/execution-strategy-engine';
import { healingMetrics } from './core/healing-metrics';
import { healLog, healWarn, healError } from './core/logger';

// One Playwright spec file = one child process (see executor.ts), so a module-level
// singleton is naturally scoped to a single run/test session. Reusing it across every
// executeActionWithHealing() call in that process lets the loop-guard and state-derailment
// counters inside HealingPipeline actually persist across steps, as they were designed to.
let pipelineInstance: HealingPipelineType | null = null;
async function getPipeline(): Promise<HealingPipelineType> {
  if (!pipelineInstance) {
    const { HealingPipeline } = await import('./pipeline/healing-pipeline');
    pipelineInstance = new HealingPipeline();
  }
  // Non-null: the block above always assigns it before this line is reached.
  return pipelineInstance!;
}

export async function executeActionWithHealing(
  page: any,
  optionsOrId: any,
  arg2?: any,
  arg3?: any,
  arg4?: any,
  arg5?: any,
  arg6?: any
) {
  let runId = '';
  let stepId: string | undefined = undefined;
  let testCaseId: string | undefined = undefined;
  let stepIndex: number | undefined = undefined;
  let actionType: 'click' | 'type' | 'verify' = 'click';
  let originalSelector = '';
  let value = '';
  let stepDescription = '';
  let executionHistory: any[] = [];
  let semanticIntent: string | undefined = undefined;

  if (optionsOrId && typeof optionsOrId === 'object') {
    runId = optionsOrId.runId;
    stepId = optionsOrId.stepId;
    testCaseId = optionsOrId.testCaseId;
    stepIndex = optionsOrId.stepIndex;
    actionType = optionsOrId.actionType;
    originalSelector = optionsOrId.originalSelector;
    value = optionsOrId.value || '';
    stepDescription = optionsOrId.stepDescription || '';
    executionHistory = optionsOrId.executionHistory || [];
    semanticIntent = optionsOrId.semanticIntent;
  } else if (typeof optionsOrId === 'string') {
    if (typeof arg2 === 'number') {
      testCaseId = optionsOrId;
      stepIndex = arg2;
      actionType = arg3 || 'click';
      originalSelector = arg4;
      value = arg5 || '';
      runId = arg6 || 'local';
    } else if (typeof arg2 === 'string') {
      stepId = optionsOrId;
      actionType = arg2 as any;
      originalSelector = arg3;
      value = arg4 || '';
      runId = arg5 || 'local';
    }
    // semanticIntent remains undefined in this branch
  }

  const logCtx = { runId, stepId: stepId || String(stepIndex ?? '') };

  try {
    const locator = page.locator(originalSelector).first();
    await locator.waitFor({ state: 'visible', timeout: 5000 });

    if (actionType === 'click') {
      await locator.click({ timeout: 5000 });
    } else if (actionType === 'type') {
      await locator.fill(value, { timeout: 5000 });
    }
    healLog('Success', logCtx, `Original action succeeded on ${originalSelector}`);
    return;
  } catch (error: any) {
    healError('Trigger', logCtx, `Action failed on ${originalSelector}. Escalating to Pure AI Self-Healing Engine...`);

    // Layer 0: many "broken selector" failures are actually interaction issues
    // (off-screen, mid-animation, needs focus/hover) rather than a locator that
    // needs healing at all. Retry the SAME selector with alternate interaction
    // strategies before touching intent inference, the DOM snapshot, or the LLM.
    if (actionType === 'click' || actionType === 'type') {
      const recoveryAction: ActionType = actionType === 'click' ? 'CLICK' : 'INPUT';
      healingMetrics.beginAttempt();
      try {
        const locator = page.locator(originalSelector).first();
        const recovery = await executionStrategyEngine.executeWithRecovery(locator, recoveryAction, value);
        if (recovery.success) {
          healLog('Recovery', logCtx, `Original selector recovered via execution strategy "${recovery.strategy}" - no healing pipeline needed.`);
          healingMetrics.recordSource('execution-recovery');
          healingMetrics.endAttempt(runId || 'local');
          return;
        }
      } catch (recoveryErr: any) {
        healWarn('Recovery', logCtx, `Execution-strategy recovery failed, escalating to healing pipeline: ${recoveryErr.message}`);
      }
      healingMetrics.endAttempt(runId || 'local');
    }

    try {
      const pipeline = await getPipeline();
      const metadata: ExecutionMetadata = {
        projectId: 'unisys',
        runId: runId || 'local',
        testCaseId: testCaseId || 'unknown',
        stepId: stepId || String(stepIndex || 'unknown'),
        previousSteps: executionHistory || [],
        businessStory: stepDescription || 'Fallback recovery',
        semanticIntent: semanticIntent
      };

      const healingResult = await pipeline.heal(page, metadata, originalSelector, actionType, value);

      if (healingResult.success) {
        healLog('Success', logCtx, 'Generic Healing Pipeline succeeded!');
        return;
      } else {
        throw new Error(`AI Healing Failed: ${healingResult.error || 'No viable candidates found'}`);
      }
    } catch (pipelineError: any) {
      if (pipelineError.name === 'HealingTimeoutException' || (pipelineError.message && pipelineError.message.includes('HealingTimeoutException'))) {
        // Previously this returned gracefully, silently marking the step as passed even though
        // nothing was verified. That masked real regressions as "healing timed out, moved on."
        // A time-budget-exhausted healing attempt is a genuine failure and must fail the step.
        healError('Abort', logCtx, `⚠️ Global time budget exhausted (30s).`);
        throw new Error(`Healing aborted: time budget exceeded for selector ${originalSelector}`);
      }
      throw pipelineError;
    }
  }
}
