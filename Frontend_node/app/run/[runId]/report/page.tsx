'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Sidebar } from '@/components/Sidebar';
import { useRunStore } from '@/lib/store';
import { getReport, getRun } from '@/lib/api';
import { BugReport, RunSummary } from '@/lib/types';
import { formatStepValue } from '@/lib/utils';
import { 
  CheckCircle, AlertTriangle, XCircle, ChevronDown, ChevronRight, 
  Search, Download, Link as LinkIcon, Code, Bug, Globe, Terminal
} from 'lucide-react';

interface ReportTestCase {
  id: string;
  name: string;
  category: string;
  status: 'PASS' | 'WARN' | 'FAIL';
  line: number;
  expected?: string;
  actual?: string;
  selector?: string;
  fix_snippet?: string;
  fix_desc?: string;
  steps: string[];
  screenshot_url?: string;
}

export default function DetailedReportPage() {
  const params = useParams();
  const router = useRouter();
  const runId = params.runId as string;

  // States
  const [filter, setFilter] = useState<'ALL' | 'PASS' | 'WARN' | 'FAIL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>('ca-2'); // Default expand first FAILED row
  const [failedTab, setFailedTab] = useState<'steps' | 'diff' | 'fix' | 'screenshot'>('steps');

  // Load report data from store or API
  const [report, setReport] = useState<{ summary: RunSummary; reports: BugReport[] } | null>(null);

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const res = await getReport(runId);
        setReport({ summary: res.summary, reports: res.reports });
        
        // Also fetch full run details to re-populate store scenarios/flows on refresh
        const runData = await getRun(runId);
        if (runData.scenarios) {
          useRunStore.getState().setScenarios(runData.scenarios);
        }
        if (runData.flows) {
          useRunStore.getState().setFlows(runData.flows);
        }
      } catch (err) {
        console.error('Failed to load report:', err);
      }
    };
    fetchReport();
  }, [runId]);

  const toggleExpand = (id: string) => {
    if (expandedId === id) {
      setExpandedId(null);
    } else {
      setExpandedId(id);
    }
  };

  const currentScenarios = useRunStore((state) => state.scenarios);
  const runStateScenarios = currentScenarios;

  // Map real database bugs and scenarios to test cases
  const actualTestCases = React.useMemo<ReportTestCase[]>(() => {
    return runStateScenarios.map((s, idx) => {
      const bug = report?.reports?.find(
        (b) => b.test_name.includes(s.id) || b.test_name.includes(s.name) || s.name.includes(b.test_name)
      );
      
      const status: 'PASS' | 'WARN' | 'FAIL' = bug 
        ? (s.priority === 'low' ? 'WARN' as const : 'FAIL' as const) 
        : 'PASS' as const;

      return {
        id: s.id,
        name: s.name,
        category: s.type === 'ui_ux' ? 'UI/UX Audit' : s.type === 'content' ? 'Content Audit' : s.type === 'functional' ? 'Functional' : 'Flow Tests',
        status,
        line: 10 + idx * 12,
        expected: bug?.expected || 'Passed compliance criteria check',
        actual: bug?.actual || 'Passed with no exceptions identified',
        selector: bug?.selector || '',
        fix_snippet: bug?.code_snippet || '',
        fix_desc: bug?.recommended_fix || 'No corrections needed.',
        steps: s.steps || ['1. Load target web page', '2. Audit elements', '3. Verify constraints'],
        screenshot_url: bug?.screenshot_url
      };
    });
  }, [runStateScenarios, report]);

  const summaryStats = React.useMemo(() => {
    const total = actualTestCases.length;
    const passed = actualTestCases.filter((tc) => tc.status === 'PASS').length;
    const warnings = actualTestCases.filter((tc) => tc.status === 'WARN').length;
    const failed = actualTestCases.filter((tc) => tc.status === 'FAIL').length;
    const passRate = total > 0 ? Math.round((passed / total) * 100) : 0;

    let performanceScore = 'Needs Improvement';
    if (passRate >= 85) {
      performanceScore = 'High';
    } else if (passRate >= 60) {
      performanceScore = 'Medium';
    }

    return { total, passed, warnings, failed, passRate, performanceScore };
  }, [actualTestCases]);

  // Set default expanded ID to the first failed test case if loaded
  useEffect(() => {
    if (actualTestCases.length > 0) {
      const firstFail = actualTestCases.find(tc => tc.status === 'FAIL');
      if (firstFail) setExpandedId(firstFail.id);
    }
  }, [actualTestCases]);

  // Filter test cases
  const filteredCases = actualTestCases.filter((tc) => {
    const matchesFilter = filter === 'ALL' || tc.status === filter;
    const matchesSearch = tc.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          tc.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="bg-bg-page text-on-surface min-h-screen flex font-sans">
      {/* SIDEBAR NAVIGATION */}
      <Sidebar runId={runId} variant="report" />

      {/* MAIN CONTENT AREA */}
      <main className="ml-[220px] flex-1 max-w-[1100px] mx-auto px-sp-8 py-sp-8 pb-sp-12">
        
        {/* Page Header */}
        <header className="flex flex-col md:flex-row justify-between items-start mb-sp-8 gap-4">
          <div>
            <h1 className="font-heading-lg text-[22px] font-bold text-on-surface mb-sp-1">
              Test Report — {report?.reports?.[0]?.page_url ? new URL(report.reports[0].page_url).hostname : 'Target Site'}
            </h1>
            <p className="font-body-sm text-text-secondary text-xs">
              Run completed · {summaryStats.passed} passed, {summaryStats.failed} failed · <span className="font-semibold text-on-surface">Dynamic Scope</span> · {summaryStats.total} tests
            </p>
          </div>
          <div className="flex gap-sp-3 shrink-0">
            <button 
              onClick={() => alert('Exporting report as PDF...')}
              className="h-[38px] px-sp-4 bg-bg-surface border border-border-default text-on-surface font-label text-xs rounded-lg hover:bg-bg-hover transition-all flex items-center gap-2 cursor-pointer font-medium"
            >
              <Download className="w-4 h-4" />
              Export PDF
            </button>
            <button 
              onClick={() => {
                navigator.clipboard.writeText(window.location.href);
                alert('Report link copied to clipboard!');
              }}
              className="h-[38px] px-sp-4 text-text-secondary hover:text-on-surface font-label text-xs rounded-lg hover:bg-bg-subtle transition-all flex items-center gap-2 cursor-pointer font-medium"
            >
              <LinkIcon className="w-4 h-4" />
              Copy Link
            </button>
          </div>
        </header>

        {/* Summary Banner Statistics */}
        <section className="bg-bg-surface border border-border-light rounded-xl p-sp-6 mb-sp-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm">
          <div className="grid grid-cols-2 md:grid-cols-4 flex-1 w-full gap-4 md:gap-0">
            <div className="flex flex-col gap-sp-1 md:border-r border-border-light px-sp-4 first:pl-0">
              <span className="font-label text-xs font-semibold text-text-tertiary uppercase tracking-wider">Passed</span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="font-stat-number text-2xl font-bold text-pass">{summaryStats.passed}</span>
                <span className="text-[11px] text-text-tertiary">/ {summaryStats.total}</span>
              </div>
            </div>
            <div className="flex flex-col gap-sp-1 md:border-r border-border-light px-sp-4">
              <span className="font-label text-xs font-semibold text-text-tertiary uppercase tracking-wider">Warnings</span>
              <span className="font-stat-number text-2xl font-bold text-warn mt-1">{summaryStats.warnings}</span>
            </div>
            <div className="flex flex-col gap-sp-1 md:border-r border-border-light px-sp-4">
              <span className="font-label text-xs font-semibold text-text-tertiary uppercase tracking-wider">Failed</span>
              <span className="font-stat-number text-2xl font-bold text-fail mt-1">{summaryStats.failed}</span>
            </div>
            <div className="flex flex-col gap-sp-1 px-sp-4">
              <span className="font-label text-xs font-semibold text-text-tertiary uppercase tracking-wider">Total</span>
              <span className="font-stat-number text-2xl font-bold text-on-surface mt-1">{summaryStats.total}</span>
            </div>
          </div>

          {/* SVG Donut Chart widget */}
          <div className="flex items-center gap-sp-6 border-t md:border-t-0 border-border-light pt-6 md:pt-0 w-full md:w-auto md:border-l md:pl-sp-8 shrink-0">
            <div className="relative flex items-center justify-center shrink-0">
              <svg className="w-16 h-16 transform -rotate-90">
                <circle className="text-bg-subtle" cx="32" cy="32" fill="transparent" r="26" stroke="currentColor" strokeWidth="6"></circle>
                <circle
                  className="text-pass"
                  cx="32"
                  cy="32"
                  fill="transparent"
                  r="26"
                  stroke="currentColor"
                  strokeDasharray="163"
                  strokeDashoffset={163 - (163 * summaryStats.passRate) / 100}
                  strokeWidth="6"
                ></circle>
              </svg>
              <span className="absolute text-xs font-bold font-sans">{summaryStats.passRate}%</span>
            </div>
            <div>
              <p className="font-heading-sm font-semibold text-sm text-on-surface">{summaryStats.passRate}% Pass Rate</p>
              <p className="font-caption text-[11px] text-text-tertiary">Performance Score: {summaryStats.performanceScore}</p>
            </div>
          </div>
        </section>

        {/* Filter Row controls */}
        <section className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-sp-4 gap-4 w-full">
          <div className="flex items-center gap-sp-3 text-xs">
            <span className="font-label text-text-secondary font-semibold">Filter by:</span>
            <div className="flex gap-sp-2">
              {(['ALL', 'FAIL', 'WARN', 'PASS'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setFilter(mode)}
                  className={`px-sp-3 py-1 text-xs rounded-full cursor-pointer transition-all ${
                    filter === mode 
                      ? 'bg-primary text-white font-semibold shadow-xs' 
                      : 'bg-bg-surface border border-border-default text-on-surface hover:bg-bg-hover'
                  }`}
                >
                  {mode === 'ALL' ? 'All' : mode === 'FAIL' ? 'Failed' : mode === 'WARN' ? 'Warnings' : 'Passed'}
                </button>
              ))}
            </div>
          </div>

          <div className="relative w-full sm:w-72">
            <span className="absolute left-sp-3 top-1/2 -translate-y-1/2 text-text-tertiary">
              <Search className="w-4 h-4" />
            </span>
            <input 
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-[38px] pl-10 pr-sp-4 border border-border-default rounded-lg text-xs focus:ring-2 focus:ring-primary/10 focus:border-primary outline-none transition-all"
              placeholder="Search test cases..."
            />
          </div>
        </section>

        {/* Test Cases List */}
        <section className="bg-bg-surface border border-border-light rounded-xl overflow-hidden mb-sp-8 shadow-xs">
          {filteredCases.length > 0 ? (
            filteredCases.map((tc) => {
              const isExpanded = expandedId === tc.id;
              
              return (
                <div 
                  key={tc.id}
                  className={`border-b border-border-light transition-colors ${
                    tc.status === 'FAIL' 
                      ? 'border-l-[4px] border-l-fail' 
                      : tc.status === 'WARN' 
                      ? 'border-l-[4px] border-l-warn' 
                      : 'border-l-[4px] border-l-pass'
                  } ${isExpanded ? (tc.status === 'FAIL' ? 'bg-fail-bg/20' : tc.status === 'WARN' ? 'bg-warn-bg/20' : 'bg-pass-bg/20') : ''}`}
                >
                  {/* Row Header Trigger */}
                  <div 
                    onClick={() => toggleExpand(tc.id)}
                    className="p-sp-4 flex items-center justify-between cursor-pointer select-none"
                  >
                    <div className="flex items-center gap-sp-4">
                      {isExpanded ? (
                        <ChevronDown className={`w-4 h-4 ${tc.status === 'FAIL' ? 'text-fail' : tc.status === 'WARN' ? 'text-warn' : 'text-pass'}`} />
                      ) : (
                        <ChevronRight className={`w-4 h-4 ${tc.status === 'FAIL' ? 'text-fail' : tc.status === 'WARN' ? 'text-warn' : 'text-pass'}`} />
                      )}
                      <h3 className="font-heading-sm text-xs font-semibold text-on-surface">{tc.name}</h3>
                      <div className="flex gap-sp-2 text-[9px] font-bold tracking-wider">
                        <span className={`px-sp-2 py-0.5 rounded ${
                          tc.status === 'FAIL' 
                            ? 'bg-fail/10 text-fail' 
                            : tc.status === 'WARN' 
                            ? 'bg-warn/10 text-warn' 
                            : 'bg-pass/10 text-pass'
                        }`}>
                          {tc.status}
                        </span>
                        <span className="px-sp-2 py-0.5 bg-bg-subtle text-text-secondary border border-border-light rounded uppercase">
                          {tc.category}
                        </span>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono text-text-tertiary select-none">Line {tc.line}</span>
                  </div>

                  {/* Expanded Diagnostics Drawer */}
                  {isExpanded && (
                    <div className="px-sp-4 pb-sp-6 pl-10 border-t border-border-light/40 pt-4 animate-fadeIn">
                      <div className="flex gap-sp-6 border-b border-border-light mb-sp-4 text-xs font-semibold">
                        <button 
                          onClick={() => setFailedTab('steps')}
                          className={`pb-sp-2 cursor-pointer ${failedTab === 'steps' ? 'text-primary border-b-2 border-primary' : 'text-text-tertiary hover:text-on-surface'}`}
                        >
                          Steps
                        </button>
                        {tc.expected && (
                          <button 
                            onClick={() => setFailedTab('diff')}
                            className={`pb-sp-2 cursor-pointer ${failedTab === 'diff' ? 'text-primary border-b-2 border-primary' : 'text-text-tertiary hover:text-on-surface'}`}
                          >
                            Expected vs Actual
                          </button>
                        )}
                        {tc.fix_snippet && (
                          <button 
                            onClick={() => setFailedTab('fix')}
                            className={`pb-sp-2 cursor-pointer ${failedTab === 'fix' ? 'text-primary border-b-2 border-primary' : 'text-text-tertiary hover:text-on-surface'}`}
                          >
                            Fix Recommendation
                          </button>
                        )}
                        <button 
                          onClick={() => setFailedTab('screenshot')}
                          className={`pb-sp-2 cursor-pointer ${failedTab === 'screenshot' ? 'text-primary border-b-2 border-primary' : 'text-text-tertiary hover:text-on-surface'}`}
                        >
                          Screenshot
                        </button>
                      </div>

                      {/* Tab panels details */}
                      {failedTab === 'steps' && (
                        <div className="space-y-sp-3 text-xs">
                          {tc.steps.map((step, sIdx) => {
                            const isLast = sIdx === tc.steps.length - 1;
                            const isFailedStep = isLast && tc.status === 'FAIL';
                            
                            return (
                              <div key={sIdx} className="flex gap-sp-3 items-start">
                                <span className={`w-5 h-5 flex items-center justify-center text-[10px] font-bold rounded-full mt-0.5 shrink-0 select-none ${
                                  isFailedStep 
                                    ? 'bg-fail-bg text-fail border border-fail-border' 
                                    : 'bg-pass-bg text-pass border border-pass-border'
                                }`}>
                                  {sIdx + 1}
                                </span>
                                <p className={`font-body-sm mt-0.5 ${isFailedStep ? 'text-fail font-semibold' : 'text-on-surface'}`}>
                                  {formatStepValue(step)}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {failedTab === 'diff' && tc.expected && (
                        <div className="flex flex-col gap-sp-2 text-xs">
                          <div className="p-sp-3 bg-bg-subtle border border-border-light rounded-lg flex items-center gap-sp-6 w-full max-w-md">
                            <div className="flex flex-col">
                              <span className="text-[9px] uppercase font-bold text-text-tertiary">Expected</span>
                              <span className="font-mono text-pass font-medium">{tc.expected}</span>
                            </div>
                            <ArrowRightIcon />
                            <div className="flex flex-col">
                              <span className="text-[9px] uppercase font-bold text-text-tertiary">Found</span>
                              <span className="font-mono text-fail font-semibold">{tc.actual}</span>
                            </div>
                          </div>
                        </div>
                      )}

                      {failedTab === 'fix' && tc.fix_snippet && (
                        <div className="bg-bg-page border border-border-light rounded-lg p-sp-4 space-y-3 max-w-2xl text-xs">
                          <div className="flex items-center gap-sp-2 text-fail font-bold">
                            <Code className="w-4 h-4" />
                            <span className="uppercase text-[11px] tracking-wider">Fix Recommendation</span>
                          </div>
                          
                          {/* Code snippets block */}
                          <div className="bg-[#2d2d2d] rounded-lg p-sp-4 text-[#a9b7c6] font-mono leading-relaxed select-all">
                            <code>{tc.fix_snippet}</code>
                          </div>
                          
                          <p className="font-body-sm text-text-secondary leading-relaxed">
                            {tc.fix_desc}
                          </p>
                        </div>
                      )}

                      {failedTab === 'screenshot' && (
                        <div className="border border-border-light rounded-lg overflow-hidden max-w-2xl bg-bg-subtle flex items-center justify-center text-text-tertiary font-body-sm text-xs relative min-h-60">
                          {tc.screenshot_url ? (
                            <img 
                              src={tc.screenshot_url} 
                              alt="Playwright execution failure screenshot" 
                              className="max-w-full max-h-96 object-contain"
                            />
                          ) : (
                            <>
                              <div className="absolute inset-0 bg-black/5 flex items-center justify-center">
                                <Bug className="w-10 h-10 text-fail/40" />
                              </div>
                              <span className="relative z-10 font-medium">No failure screenshot captured for this test case</span>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="p-sp-8 text-center text-text-secondary font-body-sm text-xs">
              No test cases matches filter parameters.
            </div>
          )}

        </section>

        {/* Footer */}
        <footer className="w-full py-sp-8 border-t border-border-light mt-sp-12 flex flex-col md:flex-row justify-between items-center text-xs font-medium text-text-tertiary text-center gap-4">
          <p>© 2026 Agentic Tester AI. All rights reserved.</p>
          <div className="flex gap-sp-4">
            <a className="hover:text-primary transition-colors" href="#">Privacy Policy</a>
            <a className="hover:text-primary transition-colors" href="#">Terms of Service</a>
            <a className="hover:text-primary transition-colors" href="#">Contact Support</a>
            <a className="hover:text-primary transition-colors" href="#">Twitter</a>
          </div>
        </footer>

      </main>
    </div>
  );
}

// Inline Helper
function ArrowRightIcon() {
  return (
    <svg className="w-4 h-4 text-text-disabled" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
    </svg>
  );
}
