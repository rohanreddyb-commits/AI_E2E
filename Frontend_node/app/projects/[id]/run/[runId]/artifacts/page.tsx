'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getRunArtifacts, API_BASE_URL } from '@/lib/api';
import { ArrowLeft, Activity, Image as ImageIcon, Video, GitBranch } from 'lucide-react';

const PHASE_LABELS: Record<string, string> = {
  step: 'Step',
  assertion: 'Assertion',
  failure: 'Failure',
  heal_event: 'Self-Healing Event',
  final_state: 'Final State'
};

const PHASE_STYLES: Record<string, string> = {
  step: 'bg-zinc-500/10 border-zinc-500/20 text-zinc-400',
  assertion: 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400',
  failure: 'bg-red-500/10 border-red-500/20 text-red-400',
  heal_event: 'bg-amber-500/10 border-amber-500/20 text-amber-400',
  final_state: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
};

function resolveArtifactUrl(filePath: string): string {
  const normalized = filePath.replace(/^\/+/, '');
  return `${API_BASE_URL}/${normalized}`;
}

export default function RunArtifactsPage() {
  const { id, runId } = useParams();
  const router = useRouter();
  const [artifacts, setArtifacts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<string>('all');

  useEffect(() => {
    if (typeof runId !== 'string') return;
    getRunArtifacts(runId)
      .then(setArtifacts)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [runId]);

  const filtered = useMemo(
    () => (typeFilter === 'all' ? artifacts : artifacts.filter(a => a.artifact_type === typeFilter)),
    [artifacts, typeFilter]
  );

  const grouped = useMemo(() => {
    const byTestCase = new Map<string, any[]>();
    for (const a of filtered) {
      const key = a.test_case_id || 'unknown';
      if (!byTestCase.has(key)) byTestCase.set(key, []);
      byTestCase.get(key)!.push(a);
    }
    return byTestCase;
  }, [filtered]);

  if (loading) {
    return <div className="p-8 text-text-secondary flex items-center gap-2"><Activity size={16} className="animate-spin" /> Loading artifacts...</div>;
  }

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-bg-page">
      <header className="mb-8 flex justify-between items-end border-b border-border-light pb-4">
        <div>
          <button
            onClick={() => router.push(`/projects/${id}/run/${runId}`)}
            className="text-xs text-text-tertiary hover:text-text-primary flex items-center gap-1 mb-2 cursor-pointer"
          >
            <ArrowLeft size={12} /> Back to run
          </button>
          <h1 className="text-2xl font-bold flex items-center gap-2 text-text-primary">
            <GitBranch className="text-text-secondary" /> Execution Artifacts
          </h1>
          <p className="text-text-secondary mt-1">All screenshots and video captured for run #{typeof runId === 'string' ? runId.slice(-6).toUpperCase() : ''}</p>
        </div>
        <div className="flex gap-2">
          {['all', 'screenshot', 'video'].map(t => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer border ${
                typeFilter === t ? 'bg-accent text-white border-accent' : 'bg-bg-surface text-text-secondary border-border-light hover:bg-bg-hover'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </header>

      {error && <div className="bg-fail-bg text-fail p-4 rounded-lg mb-6">{error}</div>}

      {filtered.length === 0 ? (
        <div className="text-center p-12 bg-bg-subtle border border-dashed border-border-default rounded-xl text-text-secondary">
          No artifacts captured for this run yet.
        </div>
      ) : (
        Array.from(grouped.entries()).map(([testCaseId, items]) => (
          <div key={testCaseId} className="mb-8">
            <h3 className="text-sm font-semibold text-text-primary mb-3">{testCaseId}</h3>
            <div className="grid grid-cols-4 gap-4">
              {items.map(a => (
                <div key={a.id} className="bg-bg-surface border border-border-light rounded-xl overflow-hidden">
                  <div className="aspect-video bg-bg-subtle flex items-center justify-center overflow-hidden">
                    {a.artifact_type === 'video' ? (
                      <video src={resolveArtifactUrl(a.file_path)} controls className="w-full h-full object-contain" />
                    ) : (
                      <img src={resolveArtifactUrl(a.file_path)} alt={a.step_description || 'Screenshot'} className="w-full h-full object-cover" />
                    )}
                  </div>
                  <div className="p-3">
                    <div className="flex items-center gap-1.5 text-[11px] text-text-tertiary mb-1.5">
                      {a.artifact_type === 'video' ? <Video size={11} /> : <ImageIcon size={11} />}
                      {a.artifact_type}
                    </div>
                    <p className="text-xs text-text-secondary truncate mb-2" title={a.step_description}>{a.step_description}</p>
                    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold border ${PHASE_STYLES[a.capture_phase] ?? PHASE_STYLES.step}`}>
                      {PHASE_LABELS[a.capture_phase] ?? a.capture_phase}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
