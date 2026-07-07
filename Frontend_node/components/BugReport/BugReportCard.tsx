import { useState } from 'react';
import { Bug, Copy, Check, ExternalLink, AlertTriangle } from 'lucide-react';
import { BugReport as BugReportType } from '../../lib/types';
import { formatStepValue } from '../../lib/utils';

interface BugReportCardProps {
  report: BugReportType;
}

export function BugReportCard({ report }: BugReportCardProps) {
  const [copiedSelector, setCopiedSelector] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const handleCopy = (text: string, setCopied: (v: boolean) => void) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="border border-status-fail-border bg-surface-panel rounded-lg shadow-md overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border-subtle bg-status-fail-bg/10">
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-sans font-bold uppercase tracking-wider bg-status-fail-border text-status-fail-text px-2 py-0.5 rounded">
            FAIL
          </span>
          <h3 className="text-sm font-semibold font-sans text-text-primary">
            {report.test_name}
          </h3>
        </div>
        <a 
          href={report.page_url} 
          target="_blank" 
          rel="noreferrer" 
          className="text-xs text-text-secondary hover:text-text-primary flex items-center gap-1 hover:underline transition-colors"
        >
          {report.page_url.replace(/^https?:\/\//, '')}
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      <div className="p-4 space-y-4 text-xs font-sans">
        {/* Steps to reproduce */}
        <div>
          <span className="text-[10px] uppercase font-bold tracking-wider text-text-tertiary block mb-1">
            Steps to Reproduce
          </span>
          <ol className="list-decimal list-inside space-y-1 text-text-secondary leading-relaxed">
            {report.steps_to_reproduce.map((step, idx) => (
              <li key={idx}>{formatStepValue(step)}</li>
            ))}
          </ol>
        </div>

        {/* Expected vs Actual */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-y border-border-subtle py-3">
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-text-tertiary block mb-1">
              Expected Output
            </span>
            <p className="text-text-secondary leading-relaxed">{report.expected}</p>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-text-tertiary block mb-1">
              Actual Output
            </span>
            <p className="text-status-fail-text leading-relaxed">{report.actual}</p>
          </div>
        </div>

        {/* Selector */}
        <div className="flex items-center justify-between bg-surface-elevated border border-border-subtle rounded-md p-2 font-mono">
          <div className="truncate pr-4 text-text-secondary select-all">
            <span className="text-text-disabled mr-1.5 select-none">Selector:</span>
            {report.selector}
          </div>
          <button
            type="button"
            onClick={() => handleCopy(report.selector, setCopiedSelector)}
            className="text-text-tertiary hover:text-text-primary p-1 hover:bg-surface-overlay rounded transition-colors cursor-pointer"
            aria-label="Copy selector"
          >
            {copiedSelector ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Recommended Fix */}
        <div className="space-y-2">
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-text-tertiary block">
              Recommended Fix
            </span>
            <p className="text-text-secondary leading-relaxed mt-1">{report.recommended_fix}</p>
          </div>
          
          {report.code_snippet && (
            <div className="relative border border-border-subtle rounded-md overflow-hidden bg-surface-elevated font-mono">
              <div className="flex items-center justify-between bg-surface-overlay px-3 py-1.5 border-b border-border-subtle text-[10px] text-text-tertiary uppercase font-bold">
                <span>Suggested Code</span>
                <button
                  type="button"
                  onClick={() => handleCopy(report.code_snippet!, setCopiedCode)}
                  className="flex items-center gap-1 hover:text-text-primary transition-colors cursor-pointer"
                >
                  {copiedCode ? (
                    <>
                      <Check className="w-3 h-3 text-green-400" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" /> Copy
                    </>
                  )}
                </button>
              </div>
              <pre className="p-3 text-[11px] overflow-x-auto text-green-400 leading-normal scrollbar-thin">
                <code>{report.code_snippet}</code>
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface BugReportProps {
  reports: BugReportType[];
}

export function BugReport({ reports }: BugReportProps) {
  if (reports.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 border border-dashed border-border-default rounded-lg text-center h-48 bg-surface-panel/30">
        <Bug className="w-8 h-8 text-text-tertiary mb-2" />
        <p className="text-sm text-text-secondary">
          No quality defects detected.
        </p>
        <p className="text-xs text-text-tertiary mt-1">
          If any E2E tests fail or warning thresholds are triggered, diagnostics reports will compile here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 px-1 text-status-fail-text font-sans font-semibold text-sm">
        <AlertTriangle className="w-4 h-4" />
        <span>Diagnostic Bug Reports ({reports.length} issues)</span>
      </div>
      <div className="space-y-4">
        {reports.map((report, idx) => (
          <BugReportCard key={idx} report={report} />
        ))}
      </div>
    </div>
  );
}
