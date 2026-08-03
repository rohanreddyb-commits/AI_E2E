// @ts-nocheck
'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Play, Pause, Square, Activity, Terminal, CheckCircle, AlertCircle, ArrowLeft, Globe, RefreshCw, TerminalSquare, ShieldAlert, MonitorPlay, Download, PlayCircle, Copy, Image as ImageIcon } from 'lucide-react';
import { API_BASE_URL } from '@/lib/api';

export default function RunExecutionPage() {
  const { id, runId } = useParams();
  const router = useRouter();
  
  const [run, setRun] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // Real-time execution logs & streams
  const [logs, setLogs] = useState<string[]>([]);
  const [screencastFrame, setScreencastFrame] = useState<string | null>(null);
  const [consoleLogs, setConsoleLogs] = useState<string[]>([]);
  const [networkLogs, setNetworkLogs] = useState<string[]>([]);
  
  // Historical run artifacts parsed from summary_json
  const [testCasesMetadata, setTestCasesMetadata] = useState<any[]>([]);
  const [activeVideoUrl, setActiveVideoUrl] = useState<string | null>(null);

  // Layout navigation
  const [activeTab, setActiveTab] = useState<'terminal' | 'console' | 'network' | 'attachments'>('terminal');
  const [consoleFilter, setConsoleFilter] = useState<'all' | 'error' | 'warning'>('all');
  const [networkFilter, setNetworkFilter] = useState<'all' | 'requests' | 'failed'>('all');

  const logsEndRef = useRef<HTMLDivElement>(null);
  const consoleEndRef = useRef<HTMLDivElement>(null);
  const networkEndRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (typeof id !== 'string' || typeof runId !== 'string') return;
    
    // Fetch initial status
    fetchRunData();

    // Setup WebSocket for live logs and frame streams using port 8001
    const wsBase = process.env.NEXT_PUBLIC_WS_URL || 'ws://127.0.0.1:8001';
    const ws = new WebSocket(`${wsBase}/ws/${runId}`);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.log) {
          const cleanLog = typeof data.log === 'string' ? data.log.trim() : String(data.log).trim();
          if (!cleanLog) return;
          
          if (data.type === 'console') {
            setConsoleLogs(prev => [...prev, cleanLog]);
          } else if (data.type === 'network') {
            setNetworkLogs(prev => [...prev, cleanLog]);
          } else {
            setLogs(prev => [...prev, cleanLog]);
          }
        } else if (data.type === 'screencast') {
          setScreencastFrame(data.screencast);
        }
      } catch (e) {}
    };

    // Poll status occasionally to detect completion
    const pollInterval = setInterval(() => {
      fetchRunData(false);
    }, 4000);

    return () => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
      clearInterval(pollInterval);
    };
  }, [id, runId]);

  // Handle auto-scrolls
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);
  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [consoleLogs]);
  useEffect(() => {
    networkEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [networkLogs]);

  // Load logs/videos if completed
  useEffect(() => {
    if (run && ['completed', 'passed', 'failed'].includes(run.status)) {
      const summary = typeof run.summary_json === 'string' ? JSON.parse(run.summary_json) : run.summary_json;
      if (summary && summary.testCases) {
        setTestCasesMetadata(summary.testCases);
        
        // Auto-select the first video/logs if available
        const firstCase = summary.testCases[0];
        if (firstCase) {
          if (firstCase.videoUrl) {
            setActiveVideoUrl(firstCase.videoUrl);
          }
          // Fetch log files
          if (firstCase.consoleUrl) {
            fetch(`${API_BASE_URL}${firstCase.consoleUrl}`)
              .then(res => res.text())
              .then(text => setConsoleLogs(text.split('\n').filter(Boolean)))
              .catch(() => {});
          }
          if (firstCase.networkUrl) {
            fetch(`${API_BASE_URL}${firstCase.networkUrl}`)
              .then(res => res.text())
              .then(text => setNetworkLogs(text.split('\n').filter(Boolean)))
              .catch(() => {});
          }
        }
      }
    }
  }, [run]);

  const fetchRunData = async (showLoading = true) => {
    if (showLoading) setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/runs/${runId}`);
      const data = await res.json();
      setRun(data);
    } catch (e) {
      console.error('Failed to load run:', e);
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  const handlePause = async () => {
    if (typeof runId !== 'string') return;
    await fetch(`${API_BASE_URL}/api/runs/${runId}/pause`, { method: 'POST' });
    setRun({ ...run, status: 'paused' });
  };

  const handleResume = async () => {
    if (typeof runId !== 'string') return;
    await fetch(`${API_BASE_URL}/api/runs/${runId}/resume`, { method: 'POST' });
    setRun({ ...run, status: 'running' });
  };

  const handleStop = async () => {
    if (typeof runId !== 'string') return;
    await fetch(`${API_BASE_URL}/api/runs/${runId}/cancel`, { method: 'POST' });
    setRun({ ...run, status: 'cancelled' });
  };

  const loadCaseLogs = (tc: any) => {
    if (tc.videoUrl) {
      setActiveVideoUrl(tc.videoUrl);
    }
    if (Array.isArray(tc.consoleLogs) && tc.consoleLogs.length > 0) {
      setConsoleLogs(tc.consoleLogs);
    } else if (tc.consoleUrl) {
      fetch(`${API_BASE_URL}${tc.consoleUrl}`)
        .then(res => res.text())
        .then(text => setConsoleLogs(text.split('\n').filter(Boolean)))
        .catch(() => {});
    }
    if (Array.isArray(tc.networkLogs) && tc.networkLogs.length > 0) {
      setNetworkLogs(tc.networkLogs);
    } else if (tc.networkUrl) {
      fetch(`${API_BASE_URL}${tc.networkUrl}`)
        .then(res => res.text())
        .then(text => setNetworkLogs(text.split('\n').filter(Boolean)))
        .catch(() => {});
    }
  };

  if (loading) return <div className="p-8 text-text-secondary bg-bg-page h-full flex items-center justify-center"><Activity className="animate-spin text-text-secondary mr-2" /> Loading execution session...</div>;

  const isFinished = ['completed', 'passed', 'failed'].includes(run?.status);
  const isRunning = run?.status === 'running';

  return (
    <div className="flex-grow flex flex-col h-full bg-bg-page text-text-primary overflow-hidden">
      {/* Header toolbar */}
      <header className="px-6 py-4 border-b border-border-light bg-bg-surface flex justify-between items-center z-10 shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={() => router.push(`/projects/${id}/run`)} className="p-2 hover:bg-bg-hover rounded-lg text-text-secondary transition-colors cursor-pointer">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-lg font-bold flex items-center gap-2 text-text-primary">Execution Viewer</h1>
            <p className="text-text-tertiary text-xs mt-0.5">Run #{runId?.toString().slice(-6).toUpperCase()}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {isFinished && (
            <a 
              href={`${API_BASE_URL}/api/runs/${runId}/download-report`}
              download={`report-${runId}.html`}
              className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <Download size={14} /> Download Developer Report
            </a>
          )}

          <div className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-2 border ${
            run?.status === 'passed' || run?.status === 'completed' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' :
            run?.status === 'failed' ? 'bg-red-500/10 border-red-500/20 text-red-400' :
            run?.status === 'paused' ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' :
            'bg-[#27272a] border-[#3f3f46] text-gray-400'
          }`}>
            {isRunning && <Activity size={12} className="animate-spin" />}
            {(run?.status === 'passed' || run?.status === 'completed') && <CheckCircle size={12} />}
            {run?.status === 'failed' && <AlertCircle size={12} />}
            {run?.status}
          </div>

          <div className="h-6 w-px bg-[#27272a] mx-2"></div>
          
          <button 
            onClick={run?.status === 'paused' ? handleResume : handlePause}
            disabled={isFinished}
            className="p-2 rounded-lg bg-[#1e1e24] border border-[#27272a] hover:bg-[#27272a] text-gray-300 disabled:opacity-50 transition-colors cursor-pointer"
            title={run?.status === 'paused' ? 'Resume' : 'Pause'}
          >
            {run?.status === 'paused' ? <Play size={16} className="text-emerald-400" /> : <Pause size={16} className="text-amber-400" />}
          </button>
          
          <button 
            onClick={handleStop}
            disabled={isFinished}
            className="p-2 rounded-lg bg-[#1e1e24] border border-[#27272a] hover:bg-[#27272a] text-gray-300 disabled:opacity-50 transition-colors cursor-pointer"
            title="Stop Run"
          >
            <Square size={16} className="text-red-500" />
          </button>
        </div>
      </header>

      {/* Main interactive grid */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        
        {/* Left Side: Simulated Browser Viewport */}
        <div className="w-[55%] flex flex-col p-6 border-r border-[#27272a] overflow-hidden justify-between">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-sm font-bold text-gray-300 flex items-center gap-1.5">
              <Globe size={16} className="text-indigo-400" /> Simulated Live Browser
            </h3>
            {isFinished && (
              <div className="flex items-center gap-2">
                <span className="text-[10px] bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded font-medium">
                  Reviewing Video Playback
                </span>
                {activeVideoUrl && (
                  <a
                    href={`${API_BASE_URL}/api/reports/download-video?path=${encodeURIComponent(activeVideoUrl)}`}
                    download="execution-video.webm"
                    className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
                    title="Download Execution Video"
                  >
                    <Download size={13} /> Download Video
                  </a>
                )}
                <a
                  href={`/projects/${id}/run/${runId}/artifacts`}
                  className="px-2.5 py-1 bg-zinc-700 hover:bg-zinc-600 text-white text-[11px] font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
                  title="View all captured artifacts"
                >
                  <ImageIcon size={13} /> Artifacts
                </a>
              </div>
            )}
          </div>

          {/* Browser Window frame */}
          <div className="flex-1 bg-[#16161a] border border-[#27272a] rounded-2xl overflow-hidden flex flex-col shadow-2xl relative min-h-0">
            {/* Browser top navigation bar */}
            <div className="bg-[#1c1c21] border-b border-[#27272a] px-4 py-2 flex items-center gap-3 shrink-0">
              <div className="flex gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500/80"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-amber-500/80"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/80"></div>
              </div>
              <div className="flex gap-1 text-gray-500">
                <div className="w-4 h-4 rounded-full flex items-center justify-center hover:bg-[#27272a] text-xs font-bold">&larr;</div>
                <div className="w-4 h-4 rounded-full flex items-center justify-center hover:bg-[#27272a] text-xs font-bold">&rarr;</div>
                <div className="w-4 h-4 rounded-full flex items-center justify-center hover:bg-[#27272a]"><RefreshCw size={10} /></div>
              </div>
              {/* Address bar */}
              <div className="flex-1 bg-[#0d0d0f] border border-[#27272a] rounded-lg px-3 py-1 text-[10px] text-gray-400 select-all font-mono truncate">
                http://live-agent-browser.unisys/execution-port/{runId}
              </div>
            </div>

            {/* Viewport Screen */}
            <div className="flex-grow bg-[#09090b] relative flex items-center justify-center overflow-hidden min-h-0">
              {isRunning && !screencastFrame && (
                <div className="text-center space-y-3 p-4 select-none">
                  <Activity className="animate-spin text-indigo-500 mx-auto" size={28} />
                  <p className="text-xs text-gray-400">Attaching CDP browser context screencast...</p>
                </div>
              )}

              {isRunning && screencastFrame && (
                <img 
                  src={`data:image/jpeg;base64,${screencastFrame}`}
                  alt="Live E2E interaction canvas"
                  className="w-full h-full object-contain select-none"
                />
              )}

              {isFinished && (
                <>
                  {activeVideoUrl ? (
                    <video 
                      src={activeVideoUrl || undefined}
                      controls 
                      autoPlay 
                      key={activeVideoUrl}
                      className="w-full h-full object-contain bg-[#09090b]"
                    />
                  ) : (
                    <div className="text-center text-xs text-gray-500 p-4">
                      No video recorded for this execution step.
                    </div>
                  )}
                </>
              )}

              {run?.status === 'queued' && (
                <div className="text-center text-xs text-gray-500">
                  Waiting in queue to start browser...
                </div>
              )}

              {run?.status === 'paused' && (
                <div className="absolute inset-0 bg-[#000]/60 flex items-center justify-center z-10 backdrop-blur-[1px]">
                  <div className="text-center space-y-2">
                    <Pause className="text-amber-500 mx-auto" size={32} />
                    <span className="text-xs font-semibold text-amber-200">Execution Paused</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Multi-tab diagnostics drawer */}
        <div className="w-[45%] flex flex-col border-l border-[#27272a] bg-[#141416] overflow-hidden min-h-0">
          {/* Tab Navigation header */}
          <div className="flex border-b border-[#27272a] bg-[#18181b] shrink-0">
            <button
              onClick={() => setActiveTab('terminal')}
              className={`flex-1 py-3 text-xs font-bold transition-all border-b-2 flex items-center justify-center gap-1.5 ${
                activeTab === 'terminal' ? 'border-indigo-500 text-indigo-400 bg-[#141416]' : 'border-transparent text-gray-400 hover:text-gray-200 hover:bg-[#202024]/30'
              }`}
            >
              <TerminalSquare size={14} /> Stdout
            </button>
            <button
              onClick={() => setActiveTab('console')}
              className={`flex-1 py-3 text-xs font-bold transition-all border-b-2 flex items-center justify-center gap-1.5 ${
                activeTab === 'console' ? 'border-indigo-500 text-indigo-400 bg-[#141416]' : 'border-transparent text-gray-400 hover:text-gray-200 hover:bg-[#202024]/30'
              }`}
            >
              <ShieldAlert size={14} /> Console
            </button>
            <button
              onClick={() => setActiveTab('network')}
              className={`flex-1 py-3 text-xs font-bold transition-all border-b-2 flex items-center justify-center gap-1.5 ${
                activeTab === 'network' ? 'border-indigo-500 text-indigo-400 bg-[#141416]' : 'border-transparent text-gray-400 hover:text-gray-200 hover:bg-[#202024]/30'
              }`}
            >
              <Globe size={14} /> Network
            </button>
            <button
              onClick={() => setActiveTab('attachments')}
              className={`flex-1 py-3 text-xs font-bold transition-all border-b-2 flex items-center justify-center gap-1.5 ${
                activeTab === 'attachments' ? 'border-indigo-500 text-indigo-400 bg-[#141416]' : 'border-transparent text-gray-400 hover:text-gray-200 hover:bg-[#202024]/30'
              }`}
            >
              <MonitorPlay size={14} /> Videos
            </button>
          </div>

          {/* Tab content area */}
          <div className="flex-grow p-5 overflow-hidden flex flex-col min-h-0">
            {activeTab === 'terminal' && (
              <div className="flex-1 bg-[#09090b] border border-[#27272a] rounded-xl flex flex-col overflow-hidden min-h-0">
                <div className="bg-[#18181b] px-4 py-2 border-b border-[#27272a] flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-1.5 text-gray-400 text-[10px] uppercase font-bold">
                    <Terminal size={12} /> Playwright Spec Terminal
                  </div>
                  <button 
                    onClick={() => navigator.clipboard.writeText(logs.join('\n'))}
                    className="flex items-center gap-1.5 text-gray-400 hover:text-white transition-colors text-[10px] uppercase font-bold"
                  >
                    <Copy size={12} /> Copy
                  </button>
                </div>
                <div className="p-4 flex-grow overflow-y-auto font-mono text-xs text-green-400/90 space-y-1.5 scrollbar-thin select-text min-h-0">
                  {logs.length === 0 ? (
                    <div className="text-gray-500 italic text-center py-8">Waiting for test output logs...</div>
                  ) : (
                    logs.map((log, idx) => (
                      <div key={idx} className="whitespace-pre-wrap leading-relaxed">{log}</div>
                    ))
                  )}
                  <div ref={logsEndRef} />
                </div>
              </div>
            )}

            {activeTab === 'console' && (
              <div className="flex-1 bg-[#09090b] border border-[#27272a] rounded-xl flex flex-col overflow-hidden min-h-0">
                <div className="bg-[#18181b] px-4 py-2 border-b border-[#27272a] flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-1.5 text-gray-400 text-[10px] uppercase font-bold">
                    <ShieldAlert size={12} /> Browser Console Stream
                  </div>
                  <div className="flex items-center gap-1 text-[10px]">
                    <button 
                      onClick={() => setConsoleFilter('all')}
                      className={`px-2 py-0.5 rounded font-semibold transition-colors cursor-pointer ${consoleFilter === 'all' ? 'bg-indigo-600 text-white' : 'bg-[#27272a] text-gray-400 hover:text-white'}`}
                    >
                      All ({consoleLogs.length})
                    </button>
                    <button 
                      onClick={() => setConsoleFilter('error')}
                      className={`px-2 py-0.5 rounded font-semibold transition-colors cursor-pointer ${consoleFilter === 'error' ? 'bg-red-600 text-white' : 'bg-[#27272a] text-gray-400 hover:text-white'}`}
                    >
                      Errors ({consoleLogs.filter(l => l.toLowerCase().includes('error')).length})
                    </button>
                    <button 
                      onClick={() => setConsoleFilter('warning')}
                      className={`px-2 py-0.5 rounded font-semibold transition-colors cursor-pointer ${consoleFilter === 'warning' ? 'bg-amber-600 text-white' : 'bg-[#27272a] text-gray-400 hover:text-white'}`}
                    >
                      Warnings ({consoleLogs.filter(l => l.toLowerCase().includes('warning') || l.toLowerCase().includes('warn')).length})
                    </button>
                  </div>
                </div>
                <div className="p-4 flex-grow overflow-y-auto font-mono text-xs space-y-2 scrollbar-thin select-text min-h-0">
                  {consoleLogs.length === 0 ? (
                    <div className="text-gray-500 italic text-center py-8">No console events captured yet.</div>
                  ) : (
                    consoleLogs
                      .filter(log => {
                        const l = log.toLowerCase();
                        if (consoleFilter === 'error') return l.includes('error');
                        if (consoleFilter === 'warning') return l.includes('warning') || l.includes('warn');
                        return true;
                      })
                      .map((log, idx) => {
                        const isError = log.toLowerCase().includes('error');
                        const isWarn = log.toLowerCase().includes('warning') || log.toLowerCase().includes('warn');
                        return (
                          <div 
                            key={idx} 
                            className={`leading-relaxed border-b border-[#27272a]/20 pb-1 ${
                              isError ? 'text-red-400' : isWarn ? 'text-amber-400' : 'text-gray-300'
                            }`}
                          >
                            {log}
                          </div>
                        );
                      })
                  )}
                  <div ref={consoleEndRef} />
                </div>
              </div>
            )}

            {activeTab === 'network' && (
              <div className="flex-1 bg-[#09090b] border border-[#27272a] rounded-xl flex flex-col overflow-hidden min-h-0">
                <div className="bg-[#18181b] px-4 py-2 border-b border-[#27272a] flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-1.5 text-gray-400 text-[10px] uppercase font-bold">
                    <Globe size={12} /> Browser Network Stream
                  </div>
                  <div className="flex items-center gap-1 text-[10px]">
                    <button 
                      onClick={() => setNetworkFilter('all')}
                      className={`px-2 py-0.5 rounded font-semibold transition-colors cursor-pointer ${networkFilter === 'all' ? 'bg-indigo-600 text-white' : 'bg-[#27272a] text-gray-400 hover:text-white'}`}
                    >
                      All ({networkLogs.length})
                    </button>
                    <button 
                      onClick={() => setNetworkFilter('requests')}
                      className={`px-2 py-0.5 rounded font-semibold transition-colors cursor-pointer ${networkFilter === 'requests' ? 'bg-blue-600 text-white' : 'bg-[#27272a] text-gray-400 hover:text-white'}`}
                    >
                      Requests ({networkLogs.filter(l => l.startsWith('request')).length})
                    </button>
                    <button 
                      onClick={() => setNetworkFilter('failed')}
                      className={`px-2 py-0.5 rounded font-semibold transition-colors cursor-pointer ${networkFilter === 'failed' ? 'bg-red-600 text-white' : 'bg-[#27272a] text-gray-400 hover:text-white'}`}
                    >
                      Failed ({networkLogs.filter(l => /response [45]\d\d/.test(l)).length})
                    </button>
                  </div>
                </div>
                <div className="p-4 flex-grow overflow-y-auto font-mono text-[11px] space-y-1.5 scrollbar-thin select-text min-h-0">
                  {networkLogs.length === 0 ? (
                    <div className="text-gray-500 italic text-center py-8">No network traffic logged.</div>
                  ) : (
                    networkLogs
                      .filter(log => {
                        if (networkFilter === 'requests') return log.startsWith('request');
                        if (networkFilter === 'failed') return /response [45]\d\d/.test(log);
                        return true;
                      })
                      .map((log, idx) => {
                        const isRequest = log.startsWith('request');
                        const isFailedStatus = /response [45]\d\d/.test(log);
                        return (
                          <div 
                            key={idx} 
                            className={`leading-relaxed border-b border-[#27272a]/25 pb-1 truncate ${
                              isRequest ? 'text-blue-300/80' : isFailedStatus ? 'text-red-400' : 'text-emerald-400/90'
                            }`}
                            title={log}
                          >
                            {log}
                          </div>
                        );
                      })
                  )}
                  <div ref={networkEndRef} />
                </div>
              </div>
            )}

            {activeTab === 'attachments' && (
              <div className="flex-1 flex flex-col min-h-0">
                <h3 className="font-semibold text-xs text-gray-300 mb-3 shrink-0">E2E Session Recordings</h3>
                
                <div className="flex-grow overflow-y-auto space-y-3 scrollbar-thin min-h-0">
                  {!isFinished ? (
                    <div className="text-center py-12 text-gray-500 italic text-xs border border-[#27272a] border-dashed rounded-xl">
                      Videos will be compiled once the execution run finishes.
                    </div>
                  ) : (
                    <>
                      {testCasesMetadata.length === 0 ? (
                        <div className="text-center py-12 text-gray-500 text-xs">
                          No recording artifacts compiled.
                        </div>
                      ) : (
                        testCasesMetadata.map((tc) => (
                          <div 
                            key={tc.testCaseId}
                            className="bg-[#1c1c21] border border-[#27272a] p-4 rounded-xl flex items-center justify-between shadow-sm transition-all"
                          >
                            <div className="min-w-0 pr-4">
                              <span className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded ${
                                tc.status === 'passed' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                              }`}>{tc.status}</span>
                              <h4 className="font-semibold text-xs text-white mt-1.5 truncate" title={tc.title}>
                                {tc.title}
                              </h4>
                            </div>
                            <div className="flex gap-2 shrink-0">
                              {tc.videoUrl && (
                                <>
                                  <button 
                                    onClick={() => loadCaseLogs(tc)}
                                    className={`px-3 py-1.5 rounded-lg text-[10px] font-semibold flex items-center gap-1 transition-colors ${
                                      activeVideoUrl === tc.videoUrl 
                                        ? 'bg-indigo-600 text-white' 
                                        : 'bg-[#27272a] text-gray-300 hover:bg-[#3f3f46]'
                                    }`}
                                  >
                                    <PlayCircle size={12} /> Play
                                  </button>
                                  <a 
                                    href={`${API_BASE_URL}/api/reports/download-video?path=${encodeURIComponent(tc.videoUrl)}`}
                                    download={`${tc.testCaseId}.webm`}
                                    className="px-3 py-1.5 bg-[#27272a] hover:bg-[#3f3f46] text-gray-300 rounded-lg text-[10px] font-semibold flex items-center gap-1 transition-colors"
                                  >
                                    <Download size={12} /> Download
                                  </a>
                                </>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
