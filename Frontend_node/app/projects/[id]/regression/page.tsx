'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ShieldAlert, RefreshCcw, FilePlus, Activity, CheckCircle } from 'lucide-react';
import { resyncProject, generateIncrementalTestPlan } from '@/lib/api';

export default function RegressionPage() {
  const { id } = useParams();
  const router = useRouter();

  const [resyncing, setResyncing] = useState(false);
  const [resyncComplete, setResyncComplete] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generatedPlanId, setGeneratedPlanId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleResync = async () => {
    if (typeof id !== 'string') return;
    setResyncing(true);
    setError(null);
    try {
      await resyncProject(id);
      // Wait a moment for simulation (in reality this is async/webhooks)
      setTimeout(() => {
        setResyncing(false);
        setResyncComplete(true);
      }, 3000);
    } catch (e: any) {
      setError(e.message);
      setResyncing(false);
    }
  };

  const handleGenerateIncremental = async () => {
    if (typeof id !== 'string') return;
    setGenerating(true);
    setError(null);
    try {
      const result = await generateIncrementalTestPlan(id);
      setGeneratedPlanId(result.id);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-bg-page">
      <header className="mb-8 border-b border-border-light pb-4">
        <h1 className="text-2xl font-bold flex items-center gap-2 text-text-primary">
          <ShieldAlert className="text-warn" /> Regression & Incremental Testing
        </h1>
        <p className="text-text-secondary mt-1">Has your application changed? Re-sync to find diffs and generate targeted tests.</p>
      </header>

      {error && <div className="bg-fail-bg text-fail p-4 rounded-lg mb-6">{error}</div>}

      <div className="grid grid-cols-2 gap-8">
        <div className="bg-bg-surface border border-border-light rounded-xl p-6 shadow-sm flex flex-col items-start h-full">
          <div className="bg-accent-light p-4 rounded-full mb-4">
            <RefreshCcw className="text-accent" size={32} />
          </div>
          <h2 className="text-xl font-bold mb-2 text-text-primary">1. Resync Application</h2>
          <p className="text-text-secondary mb-6 flex-1">
            Re-run the crawler over the authenticated app to detect new pages, missing elements, and DOM changes since the last scan.
          </p>
          <button 
            onClick={handleResync}
            disabled={resyncing || resyncComplete}
            className="w-full bg-accent text-white py-3 rounded-lg font-medium flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-50 cursor-pointer"
          >
            {resyncing ? <><Activity size={18} className="animate-spin" /> Scanning...</> : 
             resyncComplete ? <><CheckCircle size={18} className="text-success" /> Resync Complete</> :
             'Start Resync'}
          </button>
        </div>

        <div className={`bg-bg-surface border border-border-light rounded-xl p-6 shadow-sm flex flex-col items-start h-full transition-opacity ${!resyncComplete ? 'opacity-50' : 'opacity-100'}`}>
          <div className="bg-success-bg p-4 rounded-full mb-4">
            <FilePlus className="text-success" size={32} />
          </div>
          <h2 className="text-xl font-bold mb-2 text-text-primary">2. Incremental Test Generation</h2>
          <p className="text-text-secondary mb-6 flex-1">
            Using the diff from the resync, the AI will generate only the test cases needed to cover new or heavily modified areas.
          </p>
          {generatedPlanId ? (
            <button 
              onClick={() => router.push(`/projects/${id}/planning`)}
              className="w-full bg-pass text-white py-3 rounded-lg font-medium flex items-center justify-center gap-2 hover:opacity-95 cursor-pointer"
            >
              <CheckCircle size={18} /> View New Test Cases
            </button>
          ) : (
            <button 
              onClick={handleGenerateIncremental}
              disabled={!resyncComplete || generating}
              className="w-full bg-primary-container text-white py-3 rounded-lg font-medium flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-50 cursor-pointer"
            >
              {generating ? <><Activity size={18} className="animate-spin" /> Analyzing Diffs...</> : 'Generate Incremental Plan'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
