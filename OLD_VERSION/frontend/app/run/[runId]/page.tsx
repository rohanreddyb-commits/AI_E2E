'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import useSWR from 'swr';
import { 
  Play, Square, Shield, Globe, Loader2, ArrowLeft, Bug, Award, CheckCircle, 
  AlertTriangle, Clock, ChevronRight, Menu, X 
} from 'lucide-react';

import { useRunStore } from '../../../lib/store';
import { useWebSocket } from '../../../hooks/useWebSocket';
import { useTestRun } from '../../../hooks/useTestRun';
import { getReport, getRun } from '../../../lib/api';
import { TestTree } from '../../../components/TestTree/TestTree';
import { LogPane } from '../../../components/LogPane/LogPane';
import { ChatPanel } from '../../../components/ChatPanel/ChatPanel';
import { BugReport } from '../../../components/BugReport/BugReportCard';

export default function RunDashboard() {
  const params = useParams();
  const router = useRouter();
  const runId = params.runId as string;

  // Global Run State
  const { 
    status, 
    scenarios, 
    setRunId, 
    setScenarios, 
    setStatus, 
    testStatuses,
    resetStore 
  } = useRunStore();

  // Connect WebSocket logging hook
  useWebSocket(runId);

  const { stopTestRun } = useTestRun();

  // Collapsible mobile drawer states
  const [chatOpen, setChatOpen] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(1280);

  // Monitor viewport width for collapsing right sidebar
  useEffect(() => {
    setRunId(runId);
    
    // Initial fetch of scenarios if reloaded
    const fetchInitialDetails = async () => {
      try {
        const details = await getRun(runId);
        setScenarios(details.scenarios);
        setStatus(details.status as any);
      } catch (e) {
        console.error("Failed to load run details:", e);
      }
    };
    fetchInitialDetails();

    if (typeof window !== 'undefined') {
      setViewportWidth(window.innerWidth);
      const handleResize = () => setViewportWidth(window.innerWidth);
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }
  }, [runId, setRunId, setScenarios, setStatus]);

  // SWR queries the final report ONLY when run completes
  const { data: reportData, error: reportError, isLoading: loadingReport } = useSWR(
    status === 'completed' ? `report-${runId}` : null,
    () => getReport(runId),
    { revalidateOnFocus: false }
  );

  const activeConfig = scenarios.length > 0
    ? { url: scenarios[0].description, scope: 'full' }
    : { url: 'Testing...', scope: 'full' };

  const handleBackToControlPanel = () => {
    resetStore();
    router.push('/');
  };

  const isWideScreen = viewportWidth >= 1024;

  return (
    <div className="flex flex-col h-screen bg-surface-base text-text-primary overflow-hidden">
      
      {/* 1. Topbar (48px) */}
      <header className="h-12 border-b border-border-default bg-surface-panel flex items-center justify-between px-4 z-10">
        <div className="flex items-center gap-3">
          <button 
            onClick={handleBackToControlPanel}
            className="p-1 hover:bg-surface-elevated rounded-md text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
            aria-label="Back to config"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          
          <div className="flex items-center gap-2 font-mono text-xs text-text-secondary truncate max-w-[240px] md:max-w-md">
            <Globe className="w-3.5 h-3.5 text-text-tertiary" />
            <span className="truncate">{runId}</span>
          </div>
        </div>

        {/* Action Controls & Badges */}
        <div className="flex items-center gap-3">
          {/* Status Badge */}
          <div className="flex items-center gap-2 px-2.5 py-1 rounded bg-surface-elevated border border-border-subtle text-xs font-sans font-bold capitalize">
            {status === 'running' && <Loader2 className="w-3 h-3 animate-spin text-blue-400" />}
            {status === 'completed' && <CheckCircle className="w-3 h-3 text-green-400" />}
            {status === 'failed' && <AlertTriangle className="w-3 h-3 text-red-400" />}
            {status === 'stopped' && <Square className="w-3 h-3 text-yellow-400 font-bold" />}
            <span className="text-[11px] tracking-tight">{status}</span>
          </div>

          {/* Run Stop Trigger */}
          {status === 'running' ? (
            <button
              onClick={stopTestRun}
              className="flex items-center gap-1.5 bg-status-fail-border hover:bg-status-fail-text text-text-primary text-xs font-bold font-sans px-3 py-1 rounded transition-colors cursor-pointer"
            >
              <Square className="w-3.5 h-3.5" />
              Stop Run
            </button>
          ) : (
            <button
              disabled
              className="flex items-center gap-1.5 bg-surface-elevated text-text-disabled text-xs font-bold font-sans px-3 py-1 rounded border border-border-subtle"
            >
              <Play className="w-3.5 h-3.5" />
              Finished
            </button>
          )}

          {/* Floating chat toggle under 1024px */}
          {!isWideScreen && (
            <button
              onClick={() => setChatOpen(!chatOpen)}
              className="p-1 hover:bg-surface-elevated rounded-md text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
              aria-label="Toggle chat assistant"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
        </div>
      </header>

      {/* 2. Main Dashboard Area */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Left Execution Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden p-4 md:p-6 space-y-4">
          
          {/* Summary Cards */}
          {status === 'completed' && reportData?.summary && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-fadeIn">
              <div className="bg-surface-panel border border-border-default rounded-lg p-3 flex flex-col">
                <span className="text-[10px] uppercase font-bold tracking-wider text-text-tertiary">Total Executions</span>
                <span className="text-xl font-bold font-sans text-text-primary mt-1">{reportData.summary.total_run}</span>
              </div>
              <div className="bg-surface-panel border border-border-default rounded-lg p-3 flex flex-col border-l-4 border-l-green-500">
                <span className="text-[10px] uppercase font-bold tracking-wider text-text-tertiary">Passed Scenarios</span>
                <span className="text-xl font-bold font-sans text-status-pass-text mt-1">{reportData.summary.passed_count}</span>
              </div>
              <div className="bg-surface-panel border border-border-default rounded-lg p-3 flex flex-col border-l-4 border-l-yellow-500">
                <span className="text-[10px] uppercase font-bold tracking-wider text-text-tertiary">Warnings Triggered</span>
                <span className="text-xl font-bold font-sans text-status-warn-text mt-1">{reportData.summary.warning_count}</span>
              </div>
              <div className="bg-surface-panel border border-border-default rounded-lg p-3 flex flex-col border-l-4 border-l-red-500">
                <span className="text-[10px] uppercase font-bold tracking-wider text-text-tertiary">Failed Scenarios</span>
                <span className="text-xl font-bold font-sans text-status-fail-text mt-1">{reportData.summary.failed_count}</span>
              </div>
            </div>
          )}

          {/* Test Scenarios and Diagnostics splits */}
          <div className="flex-1 flex flex-col md:flex-row gap-4 min-h-0 overflow-hidden">
            {/* Scenarios Tree */}
            <div className="flex-1 overflow-y-auto pr-1 space-y-4">
              <span className="text-xs font-bold uppercase tracking-wider text-text-secondary block px-1">
                Audit Scenarios
              </span>
              <TestTree />
            </div>

            {/* Diagnostic Bug reports (only when run finishes) */}
            {status === 'completed' && (
              <div className="flex-1 overflow-y-auto pr-1">
                {loadingReport ? (
                  <div className="flex items-center justify-center h-48 border border-dashed border-border-default rounded-lg">
                    <Loader2 className="w-5 h-5 animate-spin text-accent-purple" />
                    <span className="text-xs text-text-secondary ml-2">Loading RCA Diagnostics...</span>
                  </div>
                ) : (
                  <BugReport reports={reportData?.reports || []} />
                )}
              </div>
            )}
          </div>

          {/* 3. Log Pane (Fixed height bottom console) */}
          <div className="h-40 md:h-48 flex-shrink-0">
            <LogPane />
          </div>
        </div>

        {/* 4. Chat Panel (Desktop Sidebar vs Floating collapsible Drawer) */}
        {isWideScreen ? (
          <aside className="w-64 xl:w-80 border-l border-border-default bg-surface-panel flex-shrink-0 p-4 h-full">
            <ChatPanel />
          </aside>
        ) : (
          /* Mobile Slider Drawer */
          chatOpen && (
            <div className="fixed inset-0 bg-black/60 z-40 flex justify-end">
              <div className="w-80 h-full bg-surface-panel relative p-4 animate-slideLeft">
                <button 
                  onClick={() => setChatOpen(false)}
                  className="absolute top-4 right-4 p-1 bg-surface-elevated rounded-md"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="h-full pt-6">
                  <ChatPanel />
                </div>
              </div>
            </div>
          )
        )}

      </div>
    </div>
  );
}
