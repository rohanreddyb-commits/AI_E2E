/**
 * Minimal structured logger for the healing engine.
 * Every line is taggable/greppable by run + step + stage without pulling in a logging dependency.
 */
export type HealingStage =
  | 'Trigger'
  | 'Pipeline'
  | 'CircuitBreaker'
  | 'Intent'
  | 'DOM'
  | 'Cache'
  | 'LLM'
  | 'Verify'
  | 'Recovery'
  | 'Learning'
  | 'Metrics'
  | 'Success'
  | 'Failure'
  | 'Abort'
  | 'NonBlocking';

export interface HealLogContext {
  runId?: string;
  stepId?: string;
}

function format(level: 'log' | 'warn' | 'error', stage: HealingStage, ctx: HealLogContext, message: string, extra?: unknown): string {
  const tags = [`[Healing:${stage}]`, ctx.runId ? `run=${ctx.runId}` : null, ctx.stepId ? `step=${ctx.stepId}` : null]
    .filter(Boolean)
    .join(' ');
  return extra !== undefined ? `${tags} ${message} ${JSON.stringify(extra)}` : `${tags} ${message}`;
}

export function healLog(stage: HealingStage, ctx: HealLogContext, message: string, extra?: unknown): void {
  console.log(format('log', stage, ctx, message, extra));
}

export function healWarn(stage: HealingStage, ctx: HealLogContext, message: string, extra?: unknown): void {
  console.warn(format('warn', stage, ctx, message, extra));
}

export function healError(stage: HealingStage, ctx: HealLogContext, message: string, extra?: unknown): void {
  console.error(format('error', stage, ctx, message, extra));
}
