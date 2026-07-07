import { useState } from 'react';
import { StatusDot, Status } from './StatusDot';
import { ChevronDown, ChevronUp, Copy, Check } from 'lucide-react';
import { TestScenario } from '../../lib/types';
import { formatStepValue } from '../../lib/utils';

interface TestItemProps {
  scenario: TestScenario;
  status: Status;
  duration?: number;
  error?: string;
  screenshot?: string; // Base64
}

export function TestItem({ scenario, status, duration, error, screenshot }: TestItemProps) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopySelector = (selector: string) => {
    navigator.clipboard.writeText(selector);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="border border-border-subtle rounded-md bg-surface-base hover:bg-surface-elevated transition-colors overflow-hidden">
      <div 
        className="flex items-center justify-between p-3 cursor-pointer select-none"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-3">
          <StatusDot status={status} />
          <div>
            <h4 className="text-sm font-sans font-medium text-text-primary">
              {scenario.name}
            </h4>
            <p className="text-xs text-text-secondary mt-0.5">
              {scenario.description}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {duration !== undefined && (
            <span className="text-xs font-mono text-text-secondary">
              {duration.toFixed(2)}s
            </span>
          )}
          {expanded ? <ChevronUp className="w-4 h-4 text-text-tertiary" /> : <ChevronDown className="w-4 h-4 text-text-tertiary" />}
        </div>
      </div>
      
      {expanded && (
        <div className="border-t border-border-subtle bg-surface-panel p-4 text-sm">
          <div className="mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-text-tertiary">
              Steps to execute
            </span>
            <ul className="list-decimal list-inside space-y-1 mt-1.5 text-text-secondary font-sans text-xs">
              {scenario.steps.map((step, idx) => (
                <li key={idx}>{formatStepValue(step)}</li>
              ))}
            </ul>
          </div>
          
          {error && (
            <div className="mt-3 border border-status-fail-border bg-status-fail-bg/30 text-status-fail-text rounded p-3 text-xs font-mono">
              <span className="font-bold">Failure:</span> {error}
            </div>
          )}
          
          {screenshot && (
            <div className="mt-3">
              <span className="text-xs font-bold uppercase tracking-wider text-text-tertiary block mb-1">
                Screenshot at Failure
              </span>
              <div className="relative border border-border-default rounded overflow-hidden max-w-md">
                <img 
                  src={`data:image/png;base64,${screenshot}`} 
                  alt={`Failure screenshot for ${scenario.name}`}
                  className="w-full h-auto object-contain max-h-60"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
