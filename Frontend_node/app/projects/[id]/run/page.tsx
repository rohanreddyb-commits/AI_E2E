'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getRuns, getTestPlans, API_BASE_URL } from '@/lib/api';
import { Play, Activity, CheckCircle, Clock, AlertCircle, Sparkles, CheckSquare, Square } from 'lucide-react';

export default function RunDashboard() {
  const { id } = useParams();
  const router = useRouter();
  const [runs, setRuns] = useState<any[]>([]);
  const [testCases, setTestCases] = useState<any[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof id !== 'string') return;
    loadData(id);
    const interval = setInterval(() => loadRuns(id), 5000); // poll every 5s
    return () => clearInterval(interval);
  }, [id]);

  const loadData = async (projectId: string) => {
    setLoading(true);
    try {
      await Promise.all([
        loadRuns(projectId),
        loadTestCases(projectId)
      ]);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadRuns = async (projectId: string) => {
    try {
      const data = await getRuns(projectId);
      setRuns(data || []);
    } catch (e: any) {
      console.error('Failed to load runs:', e);
    }
  };

  const loadTestCases = async (projectId: string) => {
    try {
      const plans = await getTestPlans(projectId);
      const cases = plans.flatMap(p => p.test_cases || []).filter(c => c.workflow_status === 'approved');
      setTestCases(cases);
      // Select all by default
      setSelectedIds(cases.map(c => c.id));
    } catch (e: any) {
      console.error('Failed to load test cases:', e);
    }
  };

  const handleToggleSelectAll = () => {
    if (selectedIds.length === testCases.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(testCases.map(c => c.id));
    }
  };

  const handleToggleSelect = (caseId: string) => {
    setSelectedIds(prev => 
      prev.includes(caseId) 
        ? prev.filter(item => item !== caseId) 
        : [...prev, caseId]
    );
  };

  const handleStartRun = async () => {
    if (typeof id !== 'string') return;
    if (selectedIds.length === 0) {
      setError('Please select at least one test case to execute.');
      return;
    }
    
    setTriggering(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/api/projects/${id}/runs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ testCaseIds: selectedIds }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to create execution run');
      }

      const data = await response.json();

      // Trigger the execution process for the queued run
      const executeResponse = await fetch(`${API_BASE_URL}/api/runs/${data.id}/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!executeResponse.ok) {
        const errData = await executeResponse.json();
        throw new Error(errData.error || 'Failed to start execution process');
      }
      
      await loadRuns(id);
      
      // Redirect to the live execution view directly!
      router.push(`/projects/${id}/run/${data.id}`);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setTriggering(false);
    }
  };

  if (loading && runs.length === 0) {
    return <div className="p-8 flex items-center gap-2 text-text-secondary"><Activity className="animate-spin" /> Loading run configurations...</div>;
  }

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-bg-page">
      <header className="mb-8 border-b border-border-light pb-4">
        <h1 className="text-2xl font-bold flex items-center gap-2 text-text-primary">
          <Play className="text-accent" /> Execution Dashboard
        </h1>
        <p className="text-text-secondary mt-1">Configure and monitor E2E automated test runs.</p>
      </header>

      {error && <div className="bg-fail-bg text-fail p-4 rounded-lg mb-6">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
        
        {/* Checkbox Test Selection Panel */}
        <div className="lg:col-span-2 bg-bg-surface border border-border-light rounded-xl p-6 shadow-sm flex flex-col h-[400px]">
          <div className="flex justify-between items-center mb-4 shrink-0">
            <div>
              <h3 className="font-semibold text-lg text-text-primary">Select Test Cases to Execute</h3>
              <p className="text-xs text-text-secondary">Choose which scenarios to include in this E2E run.</p>
            </div>
            {testCases.length > 0 && (
              <button 
                onClick={handleToggleSelectAll}
                className="text-xs font-semibold text-accent hover:text-indigo-400 transition-colors cursor-pointer"
              >
                {selectedIds.length === testCases.length ? 'Deselect All' : 'Select All'}
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto border border-border-light rounded-lg divide-y divide-border-light">
            {testCases.length === 0 ? (
              <div className="text-center py-12 px-4 text-text-secondary text-xs flex flex-col items-center justify-center h-full">
                <AlertCircle size={24} className="text-warn mb-2" />
                <p className="font-semibold text-text-primary">No approved test cases available.</p>
                <p className="text-text-tertiary mt-1 max-w-xs leading-normal">
                  Only approved test cases can be run. Please go to the Test Planning page and approve workflows first.
                </p>
              </div>
            ) : (
              testCases.map((tc) => {
                const isChecked = selectedIds.includes(tc.id);
                return (
                  <label 
                    key={tc.id} 
                    className="flex items-start gap-3 p-3 hover:bg-bg-subtle cursor-pointer transition-colors"
                  >
                    <input 
                      type="checkbox" 
                      checked={isChecked}
                      onChange={() => handleToggleSelect(tc.id)}
                      className="mt-1 w-4 h-4 text-accent border-border-default rounded focus:ring-accent accent-accent"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-text-primary truncate">{tc.title}</span>
                        <span className={`text-[9px] font-bold px-1 rounded uppercase ${
                          tc.priority === 'high' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                          tc.priority === 'medium' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'bg-bg-subtle text-text-tertiary border border-border-light'
                        }`}>{tc.priority}</span>
                      </div>
                      <p className="text-[10px] text-text-secondary truncate mt-0.5">{tc.description}</p>
                    </div>
                  </label>
                );
              })
            )}
          </div>
        </div>

        {/* Trigger Execution Control Panel */}
        <div className="lg:col-span-1 bg-bg-surface border border-border-light rounded-xl p-6 shadow-sm flex flex-col justify-between h-[400px]">
          <div>
            <div className="w-12 h-12 bg-accent-light border border-accent-border rounded-xl flex items-center justify-center text-accent mb-4">
              <Sparkles size={24} />
            </div>
            <h3 className="font-semibold text-lg text-text-primary mb-2">E2E Execution Monitor</h3>
            <p className="text-xs text-text-secondary leading-relaxed mb-4">
              Starting a run compiles visual workflows to Playwright specs, launches Chrome in screencast mode, and streams browser events live.
            </p>
            <div className="bg-bg-subtle p-3 rounded-lg border border-border-light text-xs text-text-primary space-y-2">
              <div className="flex justify-between">
                <span>Selected scenarios:</span>
                <span className="font-bold">{selectedIds.length} / {testCases.length}</span>
              </div>
              <div className="flex justify-between">
                <span>Target Engine:</span>
                <span className="font-mono text-[10px] text-accent">Playwright (CDP)</span>
              </div>
            </div>
          </div>

          <button
            onClick={handleStartRun}
            disabled={triggering || selectedIds.length === 0}
            className="w-full bg-accent hover:opacity-95 text-white py-3 rounded-xl flex items-center justify-center gap-2 font-semibold disabled:opacity-50 transition-colors shadow-md cursor-pointer"
          >
            {triggering ? <Activity size={16} className="animate-spin" /> : <Play size={16} />}
            {triggering ? 'Compiling & Launching...' : 'Execute Selected Cases'}
          </button>
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-text-primary">Recent Test Executions</h2>
        {runs.length === 0 ? (
          <div className="text-center p-12 bg-bg-subtle border border-dashed border-border-default rounded-xl text-text-secondary">
            No runs executed yet. Select cases above and hit Execute!
          </div>
        ) : (
          runs.map(run => (
            <div key={run.id} className="bg-bg-surface border border-border-light rounded-xl p-5 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-lg border ${
                  run.status === 'passed' || run.status === 'completed' ? 'bg-pass-bg border-pass-border text-pass' :
                  run.status === 'failed' ? 'bg-fail-bg border-fail-border text-fail' :
                  run.status === 'running' ? 'bg-warn-bg border-warn-border text-warn' : 'bg-bg-subtle border-border-light text-text-secondary'
                }`}>
                  {run.status === 'passed' || run.status === 'completed' ? <CheckCircle size={24} /> :
                   run.status === 'failed' ? <AlertCircle size={24} /> :
                   run.status === 'running' ? <Activity size={24} className="animate-spin" /> :
                   <Clock size={24} />}
                </div>
                <div>
                  <h3 className="font-semibold text-text-primary">Run #{run.id.slice(-6).toUpperCase()}</h3>
                  <div className="text-xs text-text-secondary flex gap-4 mt-1 font-medium">
                    <span>Started: {new Date(run.started_at).toLocaleString()}</span>
                    {run.completed_at && <span>Finished: {new Date(run.completed_at).toLocaleString()}</span>}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <span className={`uppercase font-bold tracking-wider text-xs ${
                  run.status === 'passed' || run.status === 'completed' ? 'text-pass' :
                  run.status === 'failed' ? 'text-fail' :
                  run.status === 'running' ? 'text-warn' : 'text-text-secondary'
                }`}>
                  {run.status}
                </span>
                <button 
                  onClick={() => router.push(`/projects/${id}/run/${run.id}`)}
                  className="block mt-2 text-xs font-semibold text-accent hover:text-indigo-400 transition-colors cursor-pointer"
                >
                  View Execution Log &rarr;
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
