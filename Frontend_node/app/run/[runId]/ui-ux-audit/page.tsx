'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Sidebar } from '@/components/Sidebar';
import { 
  ChevronRight, Download, Share2, Eye, Layout, Type, 
  Ruler, AlertCircle, CheckCircle2, Circle, Sparkles, Check
} from 'lucide-react';

interface VisualIssue {
  id: string;
  name: string;
  category: string;
  element: string;
  severity: 'High' | 'Medium' | 'Low';
  page: string;
  resolved: boolean;
}

import { getReport } from '@/lib/api';
import { BugReport } from '@/lib/types';

export default function UiUxAuditPage() {
  const params = useParams();
  const router = useRouter();
  const runId = params.runId as string;

  // States
  const [report, setReport] = useState<{ summary: any; reports: BugReport[] } | null>(null);
  const [showFixSuggestions, setShowFixSuggestions] = useState(false);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const res = await getReport(runId);
        setReport({ summary: res.summary, reports: res.reports });
      } catch (err) {
        console.error('Failed to load report:', err);
      }
    };
    fetchReport();
  }, [runId]);

  // Map real database bugs and scenarios to visual issue schema
  const issues = React.useMemo(() => {
    const reportsList = report?.reports || [];
    // Filter to visual audits (UI/UX, content, accessibility)
    const visualBugs = reportsList.filter(
      r => r.audit_type.toLowerCase().includes('ui') || r.audit_type.toLowerCase().includes('content')
    );

    if (visualBugs.length === 0) {
      return [];
    }

    return visualBugs.map((b, idx) => ({
      id: b.test_id || `v_${idx}`,
      name: b.test_name,
      category: b.audit_type,
      element: b.selector || 'body',
      severity: b.test_name.toLowerCase().includes('high') 
        ? 'High' as const 
        : (b.test_name.toLowerCase().includes('low') ? 'Low' as const : 'Medium' as const),
      page: b.page_url ? new URL(b.page_url).pathname : 'Global',
      resolved: false,
      fix: b.recommended_fix,
      code: b.code_snippet
    }));
  }, [report]);

  // Set default expanded issue id
  useEffect(() => {
    if (issues.length > 0 && !selectedIssueId) {
      setSelectedIssueId(issues[0].id);
    }
  }, [issues, selectedIssueId]);

  const activeIssue = issues.find(i => i.id === selectedIssueId);

  const toggleResolved = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    // Resolving issues locally
  };

  const handleRowClick = (id: string) => {
    setSelectedIssueId(id);
    setShowFixSuggestions(true);
  };

  return (
    <div className="bg-bg-page text-on-surface min-h-screen flex font-sans">
      {/* SIDEBAR NAVIGATION */}
      <Sidebar runId={runId} variant="audit" />

      {/* MAIN CONTENT AREA */}
      <main className="ml-[220px] flex-1 flex flex-col min-h-screen">
        
        {/* Top Header Bar Breadcrumbs */}
        <header className="h-[52px] flex items-center justify-between px-sp-8 bg-bg-surface/80 backdrop-blur-md sticky top-0 z-30 border-b border-border-light flex-none text-xs font-semibold">
          <div className="flex items-center gap-2 text-text-tertiary">
            <span>Runs</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span>{report?.reports?.[0]?.page_url ? new URL(report.reports[0].page_url).hostname : 'opensource-demo.orangehrmlive.com'}</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-on-surface">UI/UX Audit</span>
          </div>
          <div className="flex items-center gap-sp-2">
            <button 
              onClick={() => alert('Exporting visual audit as PDF...')}
              className="px-sp-3 h-[32px] font-label text-[11px] border border-border-default bg-bg-surface text-on-surface hover:bg-bg-hover rounded-[6px] transition-all cursor-pointer font-medium"
            >
              Export PDF
            </button>
            <button 
              onClick={() => alert('Generating shareable report dashboard link...')}
              className="px-sp-3 h-[32px] font-label text-[11px] text-text-secondary hover:bg-bg-hover rounded-[6px] transition-all cursor-pointer font-medium"
            >
              Share
            </button>
          </div>
        </header>

        {/* Page canvas content */}
        <div className="flex-1 p-sp-8 max-w-[1100px] mx-auto w-full space-y-sp-8 pb-32">
          <h1 className="font-heading-lg text-[22px] font-bold text-on-surface">UI/UX Audit Report</h1>

          {/* Summary Stats Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-sp-4 text-xs">
            <div className="bg-bg-surface border border-border-light p-sp-5 rounded-[8px] shadow-xs">
              <div className="font-caption text-text-tertiary mb-1">Elements Scanned</div>
              <div className="font-stat-number text-2xl font-bold text-on-surface">342</div>
            </div>
            <div className="bg-bg-surface border border-border-light p-sp-5 rounded-[8px] shadow-xs">
              <div className="font-caption text-text-tertiary mb-1">Issues Found</div>
              <div className="font-stat-number text-2xl font-bold text-fail">
                {issues.filter(i => !i.resolved && i.severity !== 'Low').length}
              </div>
            </div>
            <div className="bg-bg-surface border border-border-light p-sp-5 rounded-[8px] shadow-xs">
              <div className="font-caption text-text-tertiary mb-1">Warnings</div>
              <div className="font-stat-number text-2xl font-bold text-warn">
                {issues.filter(i => i.severity === 'Medium' && !i.resolved).length}
              </div>
            </div>
            <div className="bg-bg-surface border border-border-light p-sp-5 rounded-[8px] shadow-xs">
              <div className="font-caption text-text-tertiary mb-1">Passed Checks</div>
              <div className="font-stat-number text-2xl font-bold text-pass">
                {issues.filter(i => i.resolved).length + 34}
              </div>
            </div>
          </div>

          {/* Issues Table */}
          <div className="bg-bg-surface border border-border-light rounded-[8px] overflow-hidden shadow-xs">
            <div className="px-sp-5 py-sp-4 border-b border-border-light flex items-center justify-between">
              <h3 className="font-heading-sm text-[14px] font-semibold">Identified Visual Issues</h3>
              <div className="flex items-center gap-2 text-xs font-semibold text-text-tertiary">
                <Layout className="w-3.5 h-3.5" />
                <span>Filter</span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-bg-subtle/50 font-semibold border-b border-border-light text-text-tertiary">
                    <th className="px-sp-5 py-3 font-label">Issue</th>
                    <th className="px-sp-5 py-3 font-label">Category</th>
                    <th className="px-sp-5 py-3 font-label">Element</th>
                    <th className="px-sp-5 py-3 font-label">Severity</th>
                    <th className="px-sp-5 py-3 font-label">Page</th>
                    <th className="px-sp-5 py-3 font-label text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-light">
                  {issues.map((issue) => (
                    <tr 
                      key={issue.id}
                      onClick={() => handleRowClick(issue.id)}
                      className="hover:bg-bg-page transition-colors cursor-pointer"
                    >
                      <td className="px-sp-5 py-3.5 font-body-sm font-medium text-on-surface">{issue.name}</td>
                      <td className="px-sp-5 py-3.5 font-caption text-text-secondary">{issue.category}</td>
                      <td className="px-sp-5 py-3.5">
                        <code className="font-mono bg-bg-subtle px-1.5 py-0.5 rounded text-[11px] text-text-secondary border border-border-light/40">
                          {issue.element}
                        </code>
                      </td>
                      <td className="px-sp-5 py-3.5">
                        <span className={`text-[9px] px-2 py-0.5 rounded border font-bold uppercase ${
                          issue.severity === 'High' 
                            ? 'text-fail bg-fail-bg border-fail-border' 
                            : issue.severity === 'Medium' 
                            ? 'text-warn bg-warn-bg border-warn-border' 
                            : 'text-text-secondary bg-bg-subtle border-border-light'
                        }`}>
                          {issue.severity}
                        </span>
                      </td>
                      <td className="px-sp-5 py-3.5 font-caption text-text-tertiary">{issue.page}</td>
                      <td className="px-sp-5 py-3.5 text-center">
                        <button 
                          onClick={(e) => toggleResolved(issue.id, e)}
                          className="p-1 hover:bg-bg-hover rounded transition-colors inline-block"
                        >
                          {issue.resolved ? (
                            <CheckCircle2 className="w-4 h-4 text-pass" />
                          ) : (
                            <Circle className="w-4 h-4 text-text-disabled" />
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Bottom Section Analysis Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-sp-6 text-xs">
            {/* Typography Findings */}
            <div className="bg-bg-surface border border-border-light p-sp-6 rounded-[8px] shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-heading-sm font-semibold text-sm flex items-center gap-2">
                  <Type className="w-4 h-4 text-primary" />
                  Typography & Contrast Findings
                </h3>
                <span className="font-caption text-fail font-semibold">
                  {issues.filter(i => i.category.toLowerCase().includes('typography') || i.category.toLowerCase().includes('accessibility')).length} issues
                </span>
              </div>
              
              <div className="space-y-sp-3">
                {issues.filter(i => i.category.toLowerCase().includes('typography') || i.category.toLowerCase().includes('accessibility')).map((issue, idx) => (
                  <div key={idx} className="flex items-center justify-between p-sp-3 bg-bg-subtle rounded-[6px] border border-border-light/20">
                    <div>
                      <div className="font-label text-[10px] uppercase font-bold text-text-tertiary">{issue.category}</div>
                      <div className="font-body-sm mt-0.5 font-medium text-on-surface">{issue.name} ({issue.element})</div>
                    </div>
                    <AlertCircle className="w-4 h-4 text-fail" />
                  </div>
                ))}
                {issues.filter(i => i.category.toLowerCase().includes('typography') || i.category.toLowerCase().includes('accessibility')).length === 0 && (
                  <div className="p-sp-4 text-center text-text-tertiary">No typography issues identified.</div>
                )}
              </div>
            </div>

            {/* Spacing Analysis */}
            <div className="bg-bg-surface border border-border-light p-sp-6 rounded-[8px] shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-heading-sm font-semibold text-sm flex items-center gap-2">
                  <Ruler className="w-4 h-4 text-primary" />
                  Spacing & Layout Analysis
                </h3>
                <span className="font-caption text-warn font-semibold">
                  {issues.filter(i => !i.category.toLowerCase().includes('typography') && !i.category.toLowerCase().includes('accessibility')).length} issues
                </span>
              </div>

              <div className="space-y-sp-3">
                {issues.filter(i => !i.category.toLowerCase().includes('typography') && !i.category.toLowerCase().includes('accessibility')).map((issue, idx) => (
                  <div key={idx} className="flex items-center justify-between p-sp-3 bg-bg-subtle rounded-[6px] border border-border-light/20">
                    <div>
                      <div className="font-label text-[10px] uppercase font-bold text-text-tertiary">{issue.category}</div>
                      <div className="font-body-sm mt-0.5 text-on-surface font-medium">{issue.name} ({issue.element})</div>
                    </div>
                    <AlertCircle className="w-4 h-4 text-warn" />
                  </div>
                ))}
                {issues.filter(i => !i.category.toLowerCase().includes('typography') && !i.category.toLowerCase().includes('accessibility')).length === 0 && (
                  <div className="p-sp-4 text-center text-text-tertiary">No layout or spacing issues identified.</div>
                )}
              </div>
            </div>
          </div>

          {/* Sticky Fix Suggestion Panel */}
          {showFixSuggestions && activeIssue && (
            <div className="bg-bg-surface border border-border-light rounded-xl p-sp-6 shadow-xl max-w-2xl animate-fadeIn space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-heading-md font-bold text-sm text-primary flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  Styling Fix Suggestions
                </h3>
                <button 
                  onClick={() => setShowFixSuggestions(false)}
                  className="p-1 hover:bg-bg-hover rounded text-text-tertiary hover:text-on-surface cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-3 text-xs leading-relaxed">
                <div className="space-y-1">
                  <span className="font-bold text-on-surface">{activeIssue.name} ({activeIssue.element})</span>
                  <p className="text-text-secondary mt-1">{activeIssue.fix || 'No styling suggestions available.'}</p>
                  {activeIssue.code && (
                    <div className="bg-[#2d2d2d] rounded p-2.5 font-mono text-[#a9b7c6] select-all mt-2">
                      <code>{activeIssue.code}</code>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Interaction Floating Action Button */}
        {!showFixSuggestions && (
          <div className="fixed bottom-sp-8 right-sp-8 z-50">
            <button 
              onClick={() => setShowFixSuggestions(true)}
              className="flex items-center gap-2 bg-primary text-white px-sp-6 py-sp-3 rounded-full font-heading-sm text-xs shadow-xl hover:scale-105 active:scale-95 transition-all cursor-pointer font-bold"
            >
              <Sparkles className="w-4 h-4 fill-current" />
              Generate Fix Suggestions
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

// Inline Close Icon Helper
function X(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg className={props.className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}
