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
    const { HealingPipeline } = await import('./pipeline/healing-pipeline.js');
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

  // Resolve active target page if a previous step opened a new tab/popup (target="_blank")
  let activePage = page;
  try {
    if (page && page.context && typeof page.context === 'function') {
      const pages = page.context().pages();
      if (pages && pages.length > 0) {
        const nonClosed = pages.filter((p: any) => !p.isClosed());
        if (nonClosed.length > 0) {
          activePage = nonClosed[nonClosed.length - 1];
        }
      }
    }
  } catch (_) {}

  if (!activePage || activePage.isClosed()) {
    healError('Trigger', logCtx, `Target page, context or browser has been closed before step execution.`);
    throw new Error('Target page, context or browser has been closed');
  }

  try {
    const locator = activePage.locator(originalSelector).first();
    await locator.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {});
    await locator.waitFor({ state: 'visible', timeout: 5000 });

    if (actionType === 'click') {
      await locator.click({ timeout: 5000 });
    } else if (actionType === 'type') {
      await locator.fill(value, { timeout: 5000 });
    } else if (actionType === 'verify') {
      await locator.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {});
      const isVisible = await locator.isVisible().catch(() => false);
      if (isVisible) {
        healLog('Success', logCtx, `Original verification action succeeded on ${originalSelector}`);
        return;
      }
      throw new Error(`Element ${originalSelector} not visible for verification`);
    }
    healLog('Success', logCtx, `Original action succeeded on ${originalSelector}`);
    return;
  } catch (error: any) {
    healError('Trigger', logCtx, `Action failed on ${originalSelector}. Escalating to Pure AI Self-Healing Engine...`);

    if (activePage.isClosed()) {
      throw new Error('Target page, context or browser has been closed');
    }

    // Layer 0: many "broken selector" failures are actually interaction issues
    if (actionType === 'click' || actionType === 'type') {
      const recoveryAction: ActionType = actionType === 'click' ? 'CLICK' : 'INPUT';
      healingMetrics.beginAttempt();
      try {
        const locator = activePage.locator(originalSelector).first();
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

      const healingResult = await pipeline.heal(activePage, metadata, originalSelector, actionType, value);

      if (healingResult.success) {
        healLog('Success', logCtx, 'Generic Healing Pipeline succeeded!');
        return;
      } else {
        const errorMsg = `AI Healing Failed: ${healingResult.error || 'No viable candidates found'}`;
        if (process.env.HEAL_NON_BLOCKING === 'true') {
          healError('NonBlocking', logCtx, `⚠️ Non-blocking mode active. Continuing scenario execution despite: ${errorMsg}`);
          return;
        }
        throw new Error(errorMsg);
      }
    } catch (pipelineError: any) {
      if (process.env.HEAL_NON_BLOCKING === 'true') {
        healError('NonBlocking', logCtx, `⚠️ Non-blocking mode active. Suppressing error: ${pipelineError.message}`);
        return;
      }
      if (pipelineError.name === 'HealingTimeoutException' || (pipelineError.message && pipelineError.message.includes('HealingTimeoutException'))) {
        healError('Abort', logCtx, `⚠️ Global time budget exhausted (30s).`);
        throw new Error(`Healing aborted: time budget exceeded for selector ${originalSelector}`);
      }
      throw pipelineError;
    }
  }
}
