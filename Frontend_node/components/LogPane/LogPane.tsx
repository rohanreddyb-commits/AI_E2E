import { useEffect, useRef } from 'react';
import { useRunStore } from '../../lib/store';

const logColors = {
  pass:  'text-green-400',
  warn:  'text-yellow-400',
  fail:  'text-red-400',
  info:  'text-zinc-500',
  running:   'text-blue-400',
};

export function LogPane() {
  const logs = useRunStore((state) => state.logs);
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [logs]);

  const formatTimestamp = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    } catch (e) {
      return '00:00:00';
    }
  };

  return (
    <div className="flex flex-col h-full bg-surface-panel border border-border-default rounded-lg overflow-hidden shadow-inner">
      <div className="flex items-center justify-between px-3 py-2 border-b border-border-subtle bg-surface-elevated">
        <span className="text-xs font-mono font-bold tracking-wider text-text-secondary uppercase">
          Live Execution Logs
        </span>
        {logs.length > 0 && (
          <span className="text-[10px] font-mono bg-surface-base px-2 py-0.5 rounded text-text-tertiary">
            {logs.length} events
          </span>
        )}
      </div>
      
      <div 
        ref={containerRef}
        role="log" 
        aria-live="polite"
        className="flex-1 p-3 overflow-y-auto font-mono text-xs space-y-1.5 scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent"
      >
        {logs.length === 0 ? (
          <div className="text-text-disabled italic text-center py-4">
            Waiting for run execution to begin...
          </div>
        ) : (
          logs.map((log, index) => {
            const time = formatTimestamp(log.timestamp);
            const status = log.status || 'info';
            const colorClass = logColors[status as keyof typeof logColors] || 'text-zinc-400';
            
            // Format log message
            let msg = '';
            if (log.testName === 'Complete' || log.testName === 'Authentication & Setup') {
              msg = `[${log.testName}] ${log.step || ''}`;
            } else {
              msg = `[${log.testName}] ${log.step || (status === 'pass' ? 'Passed' : status === 'warn' ? 'Warning details detected' : 'Failed')}`;
            }

            return (
              <div key={index} className="flex items-start gap-2 hover:bg-surface-elevated/40 px-1 py-0.5 rounded transition-colors">
                <span className="text-[10px] text-text-tertiary select-none">
                  [{time}]
                </span>
                <span className={`${colorClass} whitespace-pre-wrap leading-relaxed`}>
                  {msg}
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
export default LogPane;
