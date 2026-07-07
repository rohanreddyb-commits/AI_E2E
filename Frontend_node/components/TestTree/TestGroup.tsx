import { useState } from 'react';
import { Eye, TextCursor, Zap, Route, ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TestScenario } from '../../lib/types';
import { TestItem } from './TestItem';
import { Status } from './StatusDot';

interface TestGroupProps {
  type: 'ui_ux' | 'content' | 'functional' | 'flow';
  scenarios: TestScenario[];
  testStatuses: Record<string, Status>;
  logs: any[];
}

const groupStyles = {
  ui_ux:      'bg-purple-950/40 text-purple-300 border-purple-800/80',
  content:    'bg-teal-950/40 text-teal-300 border-teal-800/80',
  functional: 'bg-blue-950/40 text-blue-300 border-blue-800/80',
  flow:       'bg-orange-950/40 text-orange-300 border-orange-800/80',
};

const groupLabels = {
  ui_ux:      'UI/UX Visual Design Audit',
  content:    'Content & Copy Audit',
  functional: 'Functional Validations Check',
  flow:       'User Journey Flow Audit',
};

const groupIcons = {
  ui_ux:      Eye,
  content:    TextCursor,
  functional: Zap,
  flow:       Route,
};

export function TestGroup({ type, scenarios, testStatuses, logs }: TestGroupProps) {
  const [open, setOpen] = useState(true);
  
  if (scenarios.length === 0) return null;

  const IconComponent = groupIcons[type];
  
  // Calculate aggregate pass/warn/fail details
  let passedCount = 0;
  let warnedCount = 0;
  let failedCount = 0;
  
  scenarios.forEach((s) => {
    const stat = testStatuses[s.id] || 'idle';
    if (stat === 'pass') passedCount++;
    else if (stat === 'warn') warnedCount++;
    else if (stat === 'fail') failedCount++;
  });

  return (
    <div className="border border-border-default rounded-lg overflow-hidden bg-surface-panel shadow-sm">
      <div 
        className={cn(
          "flex items-center justify-between p-3 border-b border-border-default cursor-pointer font-sans select-none",
          groupStyles[type]
        )}
        onClick={() => setOpen(!open)}
      >
        <div className="flex items-center gap-3">
          <IconComponent className="w-4 h-4" />
          <h3 className="text-sm font-semibold tracking-tight">
            {groupLabels[type]}
          </h3>
          <span className="text-xs px-2 py-0.5 bg-black/40 rounded-full font-mono">
            {scenarios.length} {scenarios.length === 1 ? 'test' : 'tests'}
          </span>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex gap-2 text-xs font-semibold">
            {failedCount > 0 && <span className="text-status-fail-text">{failedCount} Fail</span>}
            {warnedCount > 0 && <span className="text-status-warn-text">{warnedCount} Warn</span>}
            {passedCount > 0 && <span className="text-status-pass-text">{passedCount} Pass</span>}
          </div>
          {open ? <ChevronUp className="w-4 h-4 text-current" /> : <ChevronDown className="w-4 h-4 text-current" />}
        </div>
      </div>
      
      {open && (
        <div className="p-3 space-y-2 bg-surface-panel/50">
          {scenarios.map((s) => {
            const status = testStatuses[s.id] || 'idle';
            // Find corresponding result details inside logs list
            const runLog = logs.find(l => l.testId === s.id && l.type === 'log');
            const duration = runLog?.duration;
            
            // Extract error message
            let error = '';
            if (status === 'fail' && runLog?.audit_findings) {
              const fails = runLog.audit_findings.filter((f: any) => f.status === 'fail');
              error = fails.length > 0 ? fails[0].message : 'Test case failed.';
            } else if (status === 'warn' && runLog?.audit_findings) {
              const warns = runLog.audit_findings.filter((f: any) => f.status === 'warn');
              error = warns.length > 0 ? warns[0].message : 'Test case completed with warning.';
            }
            
            const screenshot = runLog?.screenshot;

            return (
              <TestItem
                key={s.id}
                scenario={s}
                status={status}
                duration={duration}
                error={error}
                screenshot={screenshot}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
