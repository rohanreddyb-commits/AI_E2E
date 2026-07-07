'use client';

import React, { useEffect, useState, useRef, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Sidebar } from '@/components/Sidebar';
import { useRunStore } from '@/lib/store';
import { useTestRun } from '@/hooks/useTestRun';
import { useWebSocket } from '@/hooks/useWebSocket';
import { stopRun, getRun, controlTestRunExecution } from '@/lib/api';
import { 
  Play, Pause, Square, CheckCircle2, AlertTriangle, 
  XCircle, RefreshCw, Terminal, Globe, ChevronRight, Loader2 
} from 'lucide-react';

export default function LiveExecutionPage() {
  const params = useParams();
  const router = useRouter();
  const runId = params.runId as string;

  // Hooks & Store states
  const { status, setStatus, setRunId, flows, setFlows, logs, stepStatuses, runUrl, screencastFrame } = useRunStore();
  const [isPaused, setIsPaused] = useState(false);
  const [activeTab, setActiveTab] = useState<'console' | 'flows'>('flows');
  const [autoScroll, setAutoScroll] = useState(true);
  const [iframeError, setIframeError] = useState(false);
  const [selectedFlowId, setSelectedFlowId] = useState<string | null>(null);

  const logsEndRef = useRef<HTMLDivElement>(null);
  
  useWebSocket(runId); // Establish WebSocket channel

  useEffect(() => {
    setRunId(runId);
    async function loadRunDetails() {
      try {
        const details = await getRun(runId);
        if (details.flows) {
          setFlows(details.flows);
          if (details.flows.length > 0) {
            setSelectedFlowId(details.flows[0].id);
          }
        }
        if (details.status) {
          setStatus(details.status);
        }
      } catch (err) {
        console.error('Failed to load run details:', err);
      }
    }
    loadRunDetails();
  }, [runId, setRunId, setFlows, setStatus]);

  // Autoscroll logs panel
  useEffect(() => {
    if (autoScroll) {
      logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, autoScroll]);

  // Calculate dynamic progress
  const progress = useMemo(() => {
    if (status === 'completed') return 100;
    if (flows.length === 0) return 0;
    
    let totalSteps = 0;
    let completedSteps = 0;

    flows.forEach(flow => {
      flow.steps?.forEach(step => {
        totalSteps++;
        const stepState = stepStatuses[step.id];
        if (stepState === 'pass' || stepState === 'fail') {
          completedSteps++;
        }
      });
    });

    if (totalSteps === 0) return 20;
    return Math.min(100, Math.round((completedSteps / totalSteps) * 100));
  }, [flows, stepStatuses, status]);

  // Redirect to report when execution finishes
  useEffect(() => {
    if (status === 'completed' || status === 'failed') {
      const timer = setTimeout(() => {
        router.push(`/run/${runId}/report`);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [status, router, runId]);

  const handlePauseResume = async () => {
    const nextState = !isPaused;
    setIsPaused(nextState);
    try {
      await controlTestRunExecution(runId, nextState ? 'pause' : 'resume');
    } catch (err) {
      console.error('Failed to pause/resume run:', err);
    }
  };

  const handleStopRun = async () => {
    try {
      await stopRun(runId);
      setStatus('stopped');
      router.push('/planner');
    } catch (err) {
      console.error('Error stopping run:', err);
    }
  };

  const getStepIcon = (stepId: string) => {
    const s = stepStatuses[stepId];
    switch (s) {
      case 'pass':
        return <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />;
      case 'fail':
        return <XCircle className="w-4 h-4 text-red-500 shrink-0" />;
      case 'running':
        return <RefreshCw className="w-4 h-4 text-blue-500 animate-spin shrink-0" />;
      default:
        return <span className="w-4 h-4 rounded-full border border-[#d4d4d0] shrink-0" />;
    }
  };

  const getStepTextClass = (stepId: string) => {
    const s = stepStatuses[stepId];
    switch (s) {
      case 'pass':
        return 'text-green-700 font-semibold transition-all duration-300';
      case 'fail':
        return 'text-red-700 font-bold transition-all duration-300';
      case 'running':
        return 'text-blue-600 font-bold transition-all duration-300 animate-pulse';
      default:
        return 'text-[#9b9b98] font-normal transition-all duration-300';
    }
  };

  const getFailedStepError = (stepId: string) => {
    const errorLogs = logs.filter(
      (l) => l.status === 'fail' || l.step?.toLowerCase().includes('error') || l.step?.toLowerCase().includes('fail')
    );
    if (errorLogs.length > 0) {
      const lastErr = errorLogs[errorLogs.length - 1].step || '';
      return lastErr.slice(0, 120) + (lastErr.length > 120 ? '...' : '');
    }
    return 'Action timeout or locator unresolved.';
  };

  const activeFlow = flows.find(f => f.id === selectedFlowId);

  return (
    <div className="bg-[#f9f9f8] text-[#111110] antialiased overflow-hidden h-screen flex font-sans">
      {/* SIDEBAR */}
      <Sidebar runId={runId} variant="execution" />

      {/* Main content pane */}
      <main className="flex-1 flex flex-col min-w-0 ml-[220px]">
        {/* Execution Toolbar */}
        <header className="h-[52px] bg-white border-b border-[#e8e8e5] flex items-center justify-between px-6 gap-6 flex-none z-10 shadow-3xs">
          <div className="flex flex-col min-w-0">
            <h1 className="font-bold text-sm truncate">Live Execution Cockpit</h1>
            <p className="text-[10px] text-[#9b9b98] truncate">
              Run ID: {runId} · Status: {status.toUpperCase()}
            </p>
          </div>

          {/* Progress bar */}
          <div className="flex-1 max-w-md hidden md:block">
            <div className="flex items-center justify-between text-[10px] text-[#6b6b69] font-medium mb-1">
              <span>Steps Complete: {progress}%</span>
            </div>
            <div className="h-1.5 w-full bg-[#f4f4f3] rounded-full overflow-hidden border border-[#e8e8e5]">
              <div 
                className="h-full bg-[#4f46e5] transition-all duration-500 ease-in-out" 
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button 
              onClick={handlePauseResume}
              className="h-[34px] px-3.5 border border-[#d4d4d0] bg-white rounded-lg text-xs hover:bg-[#f4f4f3] transition-colors flex items-center gap-1.5"
            >
              <Pause className="w-3.5 h-3.5" />
              {isPaused ? 'Resume' : 'Pause'}
            </button>
            <button 
              onClick={handleStopRun}
              className="h-[34px] px-3.5 bg-red-50 text-red-600 rounded-lg border border-red-200 text-xs hover:bg-red-100 transition-colors flex items-center gap-1.5 font-semibold"
            >
              <Square className="w-3.5 h-3.5" />
              Stop Run
            </button>
          </div>
        </header>

        {/* Dashboard split panels */}
        <div className="flex-1 flex overflow-hidden">
          
          {/* Left panel: Visual flows outline (30%) */}
          <section className="w-[30%] border-r border-[#e8e8e5] bg-white flex flex-col overflow-hidden h-full">
            <div className="p-4 border-b border-[#e8e8e5] flex-none">
              <h3 className="font-bold text-xs uppercase tracking-wider text-[#6b6b69]">Visual Test Scenarios</h3>
              
              {/* Flows selector tabs */}
              <div className="flex flex-col gap-1.5 mt-3">
                {flows.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setSelectedFlowId(f.id)}
                    className={`w-full text-left p-2.5 rounded-lg border text-xs font-semibold flex items-center justify-between transition-colors ${
                      selectedFlowId === f.id 
                        ? 'bg-[#eef2ff] border-[#c7d2fe] text-[#4338ca]' 
                        : 'border-[#e8e8e5] bg-[#f9f9f8] hover:bg-[#f4f4f3] text-[#6b6b69]'
                    }`}
                  >
                    <span className="truncate">{f.name}</span>
                    <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                ))}
              </div>
            </div>

            {/* Active flow nodes timeline */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-[#9b9b98] mb-2">Step Milestones</h4>
              
              {activeFlow?.steps?.map((step: any, index: number) => (
                <div 
                  key={step.id} 
                  className={`flex gap-3 items-start p-2 rounded-lg transition-all duration-300 ${
                    stepStatuses[step.id] === 'running' 
                      ? 'bg-blue-50/40 border border-blue-100 shadow-2xs' 
                      : 'border border-transparent'
                  }`}
                >
                  <div className="flex flex-col items-center flex-none mt-0.5">
                    {getStepIcon(step.id)}
                    {index < activeFlow.steps.length - 1 && (
                      <div className={`w-[2px] h-8 my-1 transition-all duration-500 ${
                        stepStatuses[step.id] === 'pass' 
                          ? 'bg-green-500' 
                          : stepStatuses[step.id] === 'running'
                          ? 'bg-blue-300 border-dashed border-l-2'
                          : 'bg-[#e8e8e5]'
                      }`} />
                    )}
                  </div>
                  <div className="space-y-1 min-w-0 flex-1">
                    <span className={`text-xs block truncate ${getStepTextClass(step.id)}`}>{step.description}</span>
                    <span className="text-[9px] text-[#9b9b98] font-mono block uppercase">{step.block_type}</span>
                    {stepStatuses[step.id] === 'fail' && (
                      <div className="text-[10px] text-red-600 bg-red-50 p-2 rounded border border-red-100 font-medium leading-relaxed max-w-xs mt-1.5 animate-fadeIn">
                        ✕ {getFailedStepError(step.id)}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Center Pane: Live Browser Stream view (40%) */}
          <section className="flex-1 border-r border-[#e8e8e5] bg-[#f4f4f3] p-4 flex flex-col h-full overflow-hidden">
            <div className="flex-1 bg-white rounded-xl overflow-hidden shadow-2xs border border-[#e8e8e5] flex flex-col relative">
              {/* Browser Header Chrome */}
              <div className="h-10 bg-white border-b border-[#e8e8e5] flex items-center px-4 gap-4 flex-none">
                <div className="flex gap-1.5 shrink-0">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-400"></div>
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-400"></div>
                  <div className="w-2.5 h-2.5 rounded-full bg-green-400"></div>
                </div>
                <div className="flex-1 bg-[#f9f9f8] h-7 rounded px-3 flex items-center justify-between text-xs text-[#6b6b69] border border-[#e8e8e5] font-mono truncate">
                  <span>{runUrl ? new URL(runUrl).hostname : 'sandbox'}</span>
                </div>
              </div>

              {/* Viewport Frame */}
              <div className="flex-1 overflow-hidden relative bg-slate-50 flex items-center justify-center">
                {screencastFrame ? (
                  <>
                    <img
                      src={`data:image/jpeg;base64,${screencastFrame}`}
                      alt="Playwright CDP Live session mirror"
                      className="w-full h-full object-contain select-none"
                    />
                    {status === 'running' && (
                      <div className="absolute top-4 right-4 bg-red-500 text-white font-semibold text-[10px] px-2 py-0.5 rounded animate-pulse shadow-md flex items-center gap-1.5 z-20">
                        <span className="w-1.5 h-1.5 bg-white rounded-full"></span> LIVE BROWSER
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-center p-6 space-y-2 select-none">
                    <Globe className="w-8 h-8 text-[#9b9b98] mx-auto animate-pulse" />
                    <p className="text-xs text-[#6b6b69]">Waiting for browser session launch...</p>
                    <p className="text-[9px] text-[#9b9b98]">Connecting Chrome DevTools Protocol screencast API.</p>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Right Pane: Logs Console terminal (30%) */}
          <section className="w-[30%] bg-[#111110] text-[#f4f4f3] flex flex-col h-full overflow-hidden">
            <div className="p-4 border-b border-[#2a2a29] flex justify-between items-center flex-none">
              <span className="text-xs font-semibold text-[#c8c8c4] flex items-center gap-2">
                <Terminal className="w-3.5 h-3.5 text-[#4f46e5]" /> Console logs
              </span>
              <button 
                onClick={() => setAutoScroll(!autoScroll)}
                className={`text-[9px] px-1.5 py-0.5 rounded font-mono ${
                  autoScroll ? 'bg-[#4f46e5] text-white' : 'bg-[#2a2a29] text-[#9b9b98]'
                }`}
              >
                AutoScroll
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 font-mono text-[11px] space-y-1.5 leading-relaxed selection:bg-[#4f46e5] selection:text-white">
              {logs.map((log, idx) => (
                <div key={idx} className="flex gap-2 items-start hover:bg-[#2a2a29]/50 py-0.5 rounded px-1 transition-colors">
                  <span className="text-[#6b6b69] select-none">{idx + 1}</span>
                  <span className="text-[#9b9b98] select-none">[{new Date(log.timestamp).toLocaleTimeString()}]</span>
                  <span className={`break-all ${
                    log.status === 'pass' 
                      ? 'text-green-400' 
                      : log.status === 'fail'
                      ? 'text-red-400'
                      : log.status === 'running'
                      ? 'text-blue-300'
                      : 'text-[#f4f4f3]'
                  }`}>
                    {log.step}
                  </span>
                </div>
              ))}
              <div ref={logsEndRef} />
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
