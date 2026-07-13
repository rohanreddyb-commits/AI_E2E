'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getAnalysis, generateQAPlan } from '@/lib/api';
import { 
  BrainCircuit, ListTodo, Activity, ShieldAlert, Users, Code2, 
  AlertTriangle, Blocks, Sparkles, X, Check, Loader2 
} from 'lucide-react';

export default function AnalysisPage() {
  const { id } = useParams();
  const router = useRouter();
  const [analysis, setAnalysis] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // E2E Case & Workflow Generation States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [generating, setGenerating] = useState(false);
  const [progressStep, setProgressStep] = useState(0); // 1 to 4
  const [genError, setGenError] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (typeof id !== 'string') return;
    setGenerating(true);
    setGenError(null);
    setProgressStep(1);

    // Increment progress steps to guide the user visually
    const timer1 = setTimeout(() => setProgressStep(2), 1500);
    const timer2 = setTimeout(() => setProgressStep(3), 3500);

    try {
      await generateQAPlan(id, prompt);
      setProgressStep(4);
      setTimeout(() => {
        setIsModalOpen(false);
        router.push(`/projects/${id}/planning`);
      }, 1000);
    } catch (err: any) {
      setGenError(err.message || 'Workflow cases generation failed.');
      setProgressStep(0);
    } finally {
      clearTimeout(timer1);
      clearTimeout(timer2);
      setGenerating(false);
    }
  };

  useEffect(() => {
    if (typeof id !== 'string') return;
    getAnalysis(id)
      .then(setAnalysis)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="p-8 flex items-center gap-2 text-text-secondary"><Activity className="animate-spin" /> Loading analysis...</div>;
  }

  if (error || !analysis) {
    return (
      <div className="p-8 flex flex-col items-center justify-center h-full text-center">
        <BrainCircuit size={48} className="text-border-default mb-4" />
        <h2 className="text-xl font-semibold mb-2">No Analysis Found</h2>
        <p className="text-text-secondary mb-6">You need to upload and analyze requirements first.</p>
        <button 
          onClick={() => router.push(`/projects/${id}/requirements`)}
          className="bg-primary-container text-white px-4 py-2 rounded-lg"
        >
          Go to Requirements
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-bg-page">
      <header className="mb-8 flex justify-between items-end border-b border-border-light pb-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BrainCircuit className="text-text-secondary" /> AI Analysis
          </h1>
          <p className="text-text-secondary mt-1">Application Understanding Model extracted from requirements.</p>
        </div>
        <button 
          onClick={() => {
            setPrompt('');
            setProgressStep(0);
            setGenError(null);
            setIsModalOpen(true);
          }}
          className="bg-[#4f46e5] hover:bg-[#4338ca] text-white px-4 py-2 rounded-lg flex items-center gap-2 font-medium hover:opacity-90 shadow-md transition-colors"
        >
          <Sparkles size={16} /> Generate Cases & Workflows
        </button>
      </header>

      <div className="space-y-8">
        
        {/* Modules & Features */}
        <section>
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-text-primary"><Blocks className="text-accent" /> Modules & Features</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {analysis.modules?.map((m: any, i: number) => (
              <div key={i} className="bg-bg-surface border border-border-light p-5 rounded-xl shadow-sm">
                <h3 className="font-bold text-lg mb-2 text-text-primary">{m.name}</h3>
                <p className="text-sm text-text-secondary mb-4">{m.description}</p>
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-text-tertiary uppercase tracking-wider">Features</h4>
                  {analysis.features?.filter((f: any) => f.module === m.name || f.module === undefined).map((f: any, j: number) => (
                    <div key={j} className="bg-bg-subtle p-2 rounded text-sm border border-border-light text-text-primary">
                      <span className="font-semibold">{f.name}:</span> {f.description}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Actors & Roles */}
        <section>
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-text-primary"><Users className="text-accent" /> Actors & Roles</h2>
          <div className="bg-bg-surface border border-border-light p-5 rounded-xl shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {analysis.roles?.map((r: any, i: number) => (
                <div key={i} className="bg-bg-subtle border border-border-default rounded-lg p-4">
                  <h3 className="font-bold mb-2 text-text-primary">{r.name}</h3>
                  <ul className="list-disc pl-4 text-sm text-text-secondary space-y-1">
                    {r.permissions?.map((p: string, j: number) => <li key={j}>{p}</li>)}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Business Rules & Validations */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <section>
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-text-primary"><Code2 className="text-accent" /> Business Rules</h2>
            <div className="bg-bg-surface border border-border-light p-5 rounded-xl shadow-sm h-full">
              <ul className="space-y-3">
                {analysis.business_rules?.map((br: any, i: number) => (
                  <li key={i} className="p-3 bg-bg-subtle border border-border-light rounded-lg text-sm text-text-primary">
                    <strong>{br.rule}</strong>
                    <p className="text-text-secondary mt-1">{br.context}</p>
                  </li>
                ))}
              </ul>
            </div>
          </section>
          
          <section>
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-text-primary"><ShieldAlert className="text-accent" /> Data Validations</h2>
            <div className="bg-bg-surface border border-border-light p-5 rounded-xl shadow-sm h-full">
              <div className="grid grid-cols-2 gap-3">
                {analysis.validations?.map((v: any, i: number) => (
                  <div key={i} className="p-2 border border-border-default rounded bg-bg-subtle text-sm text-text-primary">
                    <span className="font-semibold block">{v.field}</span>
                    <span className="text-text-secondary text-xs">{v.rule}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Edge Cases & Errors */}
        <section>
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-text-primary"><AlertTriangle className="text-accent" /> Edge Cases & Errors</h2>
          <div className="bg-bg-surface border border-border-light rounded-xl shadow-sm overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-bg-subtle text-text-secondary">
                <tr>
                  <th className="p-4 font-semibold border-b border-border-light text-text-primary">Trigger / Scenario</th>
                  <th className="p-4 font-semibold border-b border-border-light text-text-primary">Expected Behavior / Impact</th>
                </tr>
              </thead>
              <tbody>
                {analysis.edge_cases?.map((ec: any, i: number) => (
                  <tr key={`ec-${i}`} className="border-b border-border-light last:border-0 hover:bg-bg-hover transition-colors text-text-primary">
                    <td className="p-4">{ec.scenario}</td>
                    <td className="p-4 text-text-secondary">{ec.impact}</td>
                  </tr>
                ))}
                {analysis.error_scenarios?.map((err: any, i: number) => (
                  <tr key={`err-${i}`} className="border-b border-border-light last:border-0 bg-fail-bg/10 hover:bg-fail-bg/25 transition-colors text-text-primary">
                    <td className="p-4">{err.trigger}</td>
                    <td className="p-4 text-text-secondary">{err.expected_behavior}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

      </div>

      {/* Generation Progress Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-bg-surface rounded-2xl w-full max-w-md shadow-2xl border border-border-default overflow-hidden text-text-primary transition-all scale-100 animate-[fadeIn_0.2s_ease-out]">
            
            {/* Modal Header */}
            <div className="px-6 py-4 bg-bg-subtle border-b border-border-light flex justify-between items-center">
              <h3 className="font-bold text-sm text-text-primary flex items-center gap-2">
                <Sparkles className="text-accent animate-pulse" size={18} />
                Generate Cases & Workflows
              </h3>
              {!generating && (
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="text-text-tertiary hover:text-text-primary transition-colors p-1 rounded-full hover:bg-bg-hover cursor-pointer"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-6">
              {progressStep === 0 ? (
                <>
                  <p className="text-xs text-text-secondary leading-relaxed">
                    Provide optional details or focus areas (e.g. Negative scenarios, edge cases), or leave blank for a comprehensive requirement-based suite.
                  </p>
                  
                  <textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="e.g. Focus heavily on security permissions and input validators..."
                    className="w-full h-24 bg-bg-subtle border border-border-default rounded-xl px-4 py-3 text-xs text-text-primary focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent resize-none"
                  />

                  {genError && (
                    <div className="p-3 bg-fail-bg border border-fail-border text-fail text-xs rounded-xl">
                      {genError}
                    </div>
                  )}

                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={() => setIsModalOpen(false)}
                      className="flex-1 border border-border-default bg-bg-subtle hover:bg-bg-hover py-2.5 rounded-xl text-xs font-semibold text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleGenerate}
                      className="flex-1 bg-accent hover:opacity-90 py-2.5 rounded-xl text-xs font-semibold text-white shadow-md transition-colors cursor-pointer"
                    >
                      Generate Now
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-6 py-4">
                  {/* Progress steps UI */}
                  <div className="space-y-4">
                    {/* Step 1 */}
                    <div className="flex items-center gap-3">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                        progressStep > 1 ? 'bg-pass text-white' :
                        progressStep === 1 ? 'bg-accent text-white animate-pulse' : 'bg-bg-subtle text-text-disabled border border-border-default'
                      }`}>
                        {progressStep > 1 ? <Check size={12} /> : '1'}
                      </div>
                      <span className={`text-xs ${progressStep === 1 ? 'font-semibold text-text-primary' : progressStep > 1 ? 'text-text-secondary' : 'text-text-disabled'}`}>
                        Analyzing requirements...
                      </span>
                    </div>

                    {/* Step 2 */}
                    <div className="flex items-center gap-3">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                        progressStep > 2 ? 'bg-pass text-white' :
                        progressStep === 2 ? 'bg-accent text-white animate-pulse' : 'bg-bg-subtle text-text-disabled border border-border-default'
                      }`}>
                        {progressStep > 2 ? <Check size={12} /> : '2'}
                      </div>
                      <span className={`text-xs ${progressStep === 2 ? 'font-semibold text-text-primary' : progressStep > 2 ? 'text-text-secondary' : 'text-text-disabled'}`}>
                        Synthesizing test cases...
                      </span>
                    </div>

                    {/* Step 3 */}
                    <div className="flex items-center gap-3">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                        progressStep > 3 ? 'bg-pass text-white' :
                        progressStep === 3 ? 'bg-accent text-white animate-pulse' : 'bg-bg-subtle text-text-disabled border border-border-default'
                      }`}>
                        {progressStep > 3 ? <Check size={12} /> : '3'}
                      </div>
                      <span className={`text-xs ${progressStep === 3 ? 'font-semibold text-text-primary' : progressStep > 3 ? 'text-text-secondary' : 'text-text-disabled'}`}>
                        Generating E2E visual workflows...
                      </span>
                    </div>
                  </div>

                  {/* Visual loader */}
                  <div className="flex flex-col items-center justify-center pt-4">
                    {progressStep < 4 ? (
                      <Loader2 className="animate-spin text-accent w-8 h-8" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-pass-bg border border-pass-border flex items-center justify-center text-pass animate-[bounce_0.5s_ease-out]">
                        <Check size={20} />
                      </div>
                    )}
                    <span className="text-[10px] text-text-tertiary mt-3 uppercase tracking-wider font-bold">
                      {progressStep < 4 ? 'Please Wait' : 'Redirecting to planning...'}
                    </span>
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
