'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { getRtm, snapshotRtm, getStaleWorkflows, regenerateWorkflow, RtmResult, API_BASE_URL } from '@/lib/api';
import { Network, Activity, CheckCircle2, AlertTriangle, XCircle, Circle, Download, Camera, RefreshCw } from 'lucide-react';

type FilterKey = 'all' | 'covered' | 'partially_covered' | 'uncovered' | 'failed';

const STATUS_STYLES: Record<string, { label: string; classes: string; icon: React.ElementType }> = {
  covered: { label: 'Covered', classes: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400', icon: CheckCircle2 },
  partially_covered: { label: 'Partially Covered', classes: 'bg-amber-500/10 border-amber-500/20 text-amber-400', icon: AlertTriangle },
  uncovered: { label: 'Uncovered', classes: 'bg-zinc-500/10 border-zinc-500/20 text-zinc-400', icon: Circle },
  failed: { label: 'Failed', classes: 'bg-red-500/10 border-red-500/20 text-red-400', icon: XCircle }
};

function CoverageStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-bg-surface p-6 rounded-xl border border-border-light shadow-sm flex flex-col justify-center items-center">
      <h3 className="text-text-secondary font-medium mb-2 text-sm">{label}</h3>
      <span className="text-4xl font-bold text-text-primary">{value}%</span>
      <div className="w-full h-1.5 bg-bg-subtle rounded-full mt-3 overflow-hidden">
        <div className="h-full bg-accent rounded-full transition-all" style={{ width: `${Math.min(value, 100)}%` }} />
      </div>
    </div>
  );
}

export default function RtmDashboardPage() {
  const { id } = useParams();
  const [rtm, setRtm] = useState<RtmResult | null>(null);
  const [staleWorkflows, setStaleWorkflows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterKey>('all');
  const [snapshotting, setSnapshotting] = useState(false);
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);

  const load = async () => {
    if (typeof id !== 'string') return;
    try {
      const [rtmData, stale] = await Promise.all([getRtm(id), getStaleWorkflows(id)]);
      setRtm(rtmData);
      setStaleWorkflows(stale);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  const handleSnapshot = async () => {
    if (typeof id !== 'string') return;
    setSnapshotting(true);
    try {
      await snapshotRtm(id);
      await load();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSnapshotting(false);
    }
  };

  const handleRegenerate = async (workflowId: string) => {
    setRegeneratingId(workflowId);
    try {
      await regenerateWorkflow(workflowId);
      await load();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setRegeneratingId(null);
    }
  };

  if (loading) {
    return <div className="p-8 text-text-secondary flex items-center gap-2"><Activity size={16} className="animate-spin" /> Loading RTM...</div>;
  }

  if (!rtm) return null;

  const filteredRequirements = filter === 'all' ? rtm.requirements : rtm.requirements.filter(r => r.coverage_status === filter);

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-bg-page">
      <header className="mb-8 flex justify-between items-end border-b border-border-light pb-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2 text-text-primary">
            <Network className="text-text-secondary" /> Requirement Traceability Matrix
          </h1>
          <p className="text-text-secondary mt-1">
            Requirement → Test Plan → Test Case → Workflow → Generated Spec → Execution Result
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleSnapshot}
            disabled={snapshotting}
            className="px-3.5 py-2 bg-bg-subtle hover:bg-bg-hover border border-border-default text-text-primary rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Camera size={14} className={snapshotting ? 'animate-pulse' : ''} /> Snapshot
          </button>
          <a
            href={`${API_BASE_URL}/api/projects/${id}/rtm/export?format=pdf`}
            download={`rtm-${id}.pdf`}
            className="px-3.5 py-2 bg-zinc-700 hover:bg-zinc-600 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download size={14} /> PDF
          </a>
          <a
            href={`${API_BASE_URL}/api/projects/${id}/rtm/export?format=xlsx`}
            download={`rtm-${id}.xlsx`}
            className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download size={14} /> Excel
          </a>
        </div>
      </header>

      {error && <div className="bg-fail-bg text-fail p-4 rounded-lg mb-6">{error}</div>}

      <div className="grid grid-cols-3 gap-6 mb-6">
        <CoverageStat label="Requirement Coverage" value={rtm.requirement_coverage_pct} />
        <CoverageStat label="Test Coverage" value={rtm.test_coverage_pct} />
        <CoverageStat label="Execution Coverage" value={rtm.execution_coverage_pct} />
      </div>

      <div className="flex gap-2 mb-6">
        {(['all', 'covered', 'partially_covered', 'uncovered', 'failed'] as FilterKey[]).map(key => {
          const count = key === 'all' ? rtm.total_requirements : rtm.requirements.filter(r => r.coverage_status === key).length;
          const isActive = filter === key;
          return (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                isActive ? 'bg-accent text-white border-accent' : 'bg-bg-surface text-text-secondary border-border-light hover:bg-bg-hover'
              }`}
            >
              {key === 'all' ? 'All' : STATUS_STYLES[key].label} ({count})
            </button>
          );
        })}
      </div>

      {staleWorkflows.length > 0 && (
        <div className="mb-6 bg-amber-500/5 border border-amber-500/20 rounded-xl p-4">
          <h3 className="text-amber-400 font-semibold text-sm mb-2 flex items-center gap-2">
            <AlertTriangle size={14} /> {staleWorkflows.length} workflow(s) impacted by a requirement change — regeneration needed
          </h3>
          <div className="space-y-2">
            {staleWorkflows.map((wf: any) => (
              <div key={wf.id} className="flex items-center justify-between text-xs bg-bg-surface border border-border-light rounded-lg px-3 py-2">
                <span className="text-text-primary">{wf.test_case_title} <span className="text-text-tertiary">(v{wf.version})</span></span>
                <button
                  onClick={() => handleRegenerate(wf.id)}
                  disabled={regeneratingId === wf.id}
                  className="flex items-center gap-1.5 px-2.5 py-1 bg-accent text-white rounded-md font-semibold disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw size={11} className={regeneratingId === wf.id ? 'animate-spin' : ''} /> Regenerate
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-bg-surface border border-border-light rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-bg-subtle text-text-tertiary text-xs uppercase font-semibold">
            <tr>
              <th className="text-left px-4 py-3">Req Key</th>
              <th className="text-left px-4 py-3">Type</th>
              <th className="text-left px-4 py-3">Title</th>
              <th className="text-center px-4 py-3">Linked Tests</th>
              <th className="text-center px-4 py-3">Executed</th>
              <th className="text-center px-4 py-3">Passed</th>
              <th className="text-left px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-light">
            {filteredRequirements.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-10 text-text-tertiary">No requirements in this view.</td></tr>
            ) : filteredRequirements.map(r => {
              const style = STATUS_STYLES[r.coverage_status];
              const Icon = style.icon;
              return (
                <tr key={r.id} className="hover:bg-bg-hover/50">
                  <td className="px-4 py-3 font-mono text-text-secondary">{r.req_key}</td>
                  <td className="px-4 py-3 text-text-tertiary">{r.req_type}</td>
                  <td className="px-4 py-3 text-text-primary">{r.title}</td>
                  <td className="px-4 py-3 text-center text-text-secondary">{r.linked_test_case_count}</td>
                  <td className="px-4 py-3 text-center text-text-secondary">{r.executed_test_case_count}</td>
                  <td className="px-4 py-3 text-center text-text-secondary">{r.passed_test_case_count}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${style.classes}`}>
                      <Icon size={12} /> {style.label}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
