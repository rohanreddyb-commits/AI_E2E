import { cn } from '@/lib/utils';

export type Status = 'pass' | 'warn' | 'fail' | 'running' | 'idle';

const styles: Record<Status, string> = {
  pass:    'bg-green-500 ring-1 ring-green-700',
  warn:    'bg-yellow-400 ring-1 ring-yellow-600',
  fail:    'bg-red-500 ring-1 ring-red-700',
  running: 'bg-blue-400 ring-1 ring-blue-600 animate-pulse',
  idle:    'bg-zinc-700 ring-1 ring-zinc-600',
};

const labels: Record<Status, string> = {
  pass: 'Passed', warn: 'Warning', fail: 'Failed',
  running: 'Running', idle: 'Pending',
};

export function StatusDot({ status }: { status: Status }) {
  return (
    <span
      className={cn('w-2 h-2 rounded-full inline-block flex-shrink-0', styles[status])}
      aria-label={labels[status]}
    />
  );
}
