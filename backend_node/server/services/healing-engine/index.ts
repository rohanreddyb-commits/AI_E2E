import { HealingPipeline } from './pipeline/healing-pipeline';
import { ExecutionMetadata } from './core/types';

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
  }

  try {
    const locator = page.locator(originalSelector).first();
    await locator.waitFor({ state: 'visible', timeout: 5000 });
    
    if (actionType === 'click') {
      await locator.click({ timeout: 5000 });
    } else if (actionType === 'type') {
      await locator.fill(value, { timeout: 5000 });
    }
    console.log(`[Healing:Success] Original action succeeded on ${originalSelector}`);
    return;
  } catch (error: any) {
    console.error(`[Healing:Trigger] Action failed on ${originalSelector}. Escalating to Pure AI Self-Healing Engine...`);
    
    try {
      const { HealingPipeline } = await import('./pipeline/healing-pipeline');
      const pipeline = new HealingPipeline();
      const metadata: ExecutionMetadata = {
        projectId: 'unisys',
        runId: runId || 'local',
        testCaseId: testCaseId || 'unknown',
        stepId: stepId || String(stepIndex || 'unknown'),
        previousSteps: executionHistory || [],
        businessStory: stepDescription || 'Fallback recovery'
      };
      
      const healingResult = await pipeline.heal(page, metadata, originalSelector, actionType, value);
      
      if (healingResult.success) {
        console.log('[Healing:Recovery] Generic Healing Pipeline succeeded!');
        return;
      } else {
        throw new Error(`AI Healing Failed: ${healingResult.error || 'No viable candidates found'}`);
      }
    } catch (pipelineError: any) {
      if (pipelineError.name === 'HealingTimeoutException' || (pipelineError.message && pipelineError.message.includes('HealingTimeoutException'))) {
        console.warn(`[Healing:Abort] ⚠️ Global time budget exhausted (30s). Aborting to prevent Playwright hang.`);
        return; // Fail gracefully
      }
      throw pipelineError;
    }
  }
}
