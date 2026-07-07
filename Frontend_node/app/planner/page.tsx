'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useRunStore } from '@/lib/store';
import { generateVisualFlows } from '@/lib/api';
import { Sidebar } from '@/components/Sidebar';
import { 
  Sparkles, Bot, ShieldCheck, CheckCircle2, 
  ArrowRight, List, AlertTriangle, Layers, RotateCw, Loader2 
} from 'lucide-react';

export default function PlannerPage() {
  const router = useRouter();
  const { runId, runUrl, qaPlan, setFlows } = useRunStore();

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fallback to home if no active plan
  useEffect(() => {
    if (!runId || !qaPlan) {
      router.push('/');
    }
  }, [runId, qaPlan, router]);

  const handleGenerateFlows = async () => {
    if (!runId) return;
    setGenerating(true);
    setError(null);

    try {
      const generatedFlows = await generateVisualFlows(runId);
      setFlows(generatedFlows);
      
      // Navigate to the flow builder of the first generated flow
      if (generatedFlows.length > 0) {
        router.push(`/flow-builder/${generatedFlows[0].id}`);
      } else {
        setError('No visual flows were generated.');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to compile visual flows');
    } finally {
      setGenerating(false);
    }
  };

  if (!qaPlan) return null;

  return (
    <div className="bg-[#f9f9f8] text-[#111110] min-h-screen flex font-sans">
      {/* SIDEBAR */}
      <Sidebar runId={runId || ''} variant="planner" />

      {/* MAIN CONTAINER */}
      <main className="ml-[220px] flex-1 min-h-screen p-6 space-y-6 pb-24">
        {/* Page Header */}
        <header className="flex justify-between items-center">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-[#6b6b69] uppercase tracking-wider">Plan Generation</span>
            <h1 className="font-bold text-2xl">AI QA Test Plan</h1>
          </div>
          <button
            onClick={handleGenerateFlows}
            disabled={generating}
            className="px-4 h-[38px] bg-[#4f46e5] text-white rounded-lg text-xs hover:bg-[#4338ca] transition-colors font-semibold flex items-center gap-2 shadow-sm disabled:opacity-50"
          >
            {generating ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Generating flows...
              </>
            ) : (
              <>
                Generate Visual Flows <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </header>

        {error && <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-xs">{error}</div>}

        {/* Feature Overview Card */}
        <section className="bg-white border border-[#e8e8e5] rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 text-[#4f46e5] font-semibold text-sm">
            <Sparkles className="w-4 h-4" />
            <span>Scope Analysis Summary</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
            <div className="space-y-1">
              <span className="text-xs text-[#9b9b98] uppercase">Feature Target</span>
              <p className="font-semibold text-sm">{qaPlan.featureName}</p>
            </div>
            <div className="space-y-1">
              <span className="text-xs text-[#9b9b98] uppercase">Business Goal</span>
              <p className="text-xs text-[#6b6b69] leading-relaxed">{qaPlan.businessGoal}</p>
            </div>
            <div className="space-y-1">
              <span className="text-xs text-[#9b9b98] uppercase">Test Objective</span>
              <p className="text-xs text-[#6b6b69] leading-relaxed">{qaPlan.testObjective}</p>
            </div>
          </div>

          {/* Preconditions */}
          <div className="border-t border-[#e8e8e5] pt-4 space-y-2">
            <h4 className="text-xs font-semibold text-[#6b6b69] uppercase tracking-wide">Common Preconditions</h4>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-[#6b6b69]">
              {qaPlan.preconditions.map((item, i) => (
                <li key={i} className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#4f46e5]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Scenarios Grid */}
        <section className="space-y-3">
          <h2 className="font-semibold text-[#111110] text-sm uppercase tracking-wide">Test Scenarios Generated ({qaPlan.scenarios.length})</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {qaPlan.scenarios.map((sc) => (
              <div 
                key={sc.id} 
                className="bg-white border border-[#e8e8e5] rounded-xl p-5 hover:border-[#4f46e5]/40 transition-colors flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex justify-between items-start">
                    <h3 className="font-semibold text-sm text-[#111110]">{sc.name}</h3>
                    <div className="flex gap-2">
                      <span className={`text-[10px] px-2 py-0.5 rounded font-medium border ${
                        sc.priority === 'high' 
                          ? 'bg-red-50 text-red-700 border-red-200' 
                          : sc.priority === 'medium'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}>
                        {sc.priority.toUpperCase()}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded font-medium border bg-[#eef2ff] text-[#4f46e5] border-[#c7d2fe]">
                        {sc.type.toUpperCase()}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-[#6b6b69] leading-relaxed">{sc.description}</p>

                  {/* Assertion Verification points */}
                  <div className="space-y-1.5 pt-2">
                    <span className="text-[10px] font-semibold text-[#9b9b98] uppercase">Expected Assertions:</span>
                    <div className="space-y-1">
                      {sc.assertions.map((as, i) => (
                        <div key={i} className="flex items-center gap-1.5 text-xs text-[#6b6b69]">
                          <span className="w-1 h-1 bg-[#4f46e5] rounded-full shrink-0"></span>
                          <span>{as}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="border-t border-[#e8e8e5] pt-3 mt-4 flex justify-between items-center">
                  <span className="text-[10px] text-[#9b9b98]">
                    {sc.happyPath ? '✓ Happy Path Scenario' : '⚠ Edge Case Scenario'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
