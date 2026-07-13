'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getTestPlans, generateQAPlan } from '@/lib/api';
import { ListTodo, Plus, Activity, Play, Settings2, CheckCircle2, AlertCircle } from 'lucide-react';

export default function PlanningPage() {
  const { id } = useParams();
  const router = useRouter();
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof id !== 'string') return;
    loadPlans(id);
  }, [id]);

  const loadPlans = async (projectId: string) => {
    try {
      const data = await getTestPlans(projectId);
      setPlans(data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    if (typeof id !== 'string') return;
    setGenerating(true);
    setError(null);
    try {
      await generateQAPlan(id, prompt);
      setPrompt('');
      await loadPlans(id);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return <div className="p-8 flex items-center gap-2 text-text-secondary"><Activity className="animate-spin" /> Loading test plans...</div>;
  }

  // Get all approved test cases across all suites
  const approvedCases = plans.flatMap(plan => 
    (plan.test_cases || []).map((tc: any) => ({ ...tc, suiteType: plan.suite_type }))
  ).filter(tc => tc.workflow_status === 'approved');

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-bg-page">
      <header className="mb-8 border-b border-border-light pb-4">
        <h1 className="text-2xl font-bold flex items-center gap-2 text-text-primary">
          <ListTodo className="text-text-secondary" /> Test Planning
        </h1>
        <p className="text-text-secondary mt-1">Generate and manage QA test suites and test cases.</p>
      </header>

      {error && <div className="bg-fail-bg text-fail p-4 rounded-lg mb-6">{error}</div>}

      <div className="bg-bg-surface border border-border-light rounded-xl p-6 mb-8 shadow-sm">
        <h3 className="font-semibold text-lg mb-2 text-text-primary">Generate New Test Suite</h3>
        <p className="text-sm text-text-secondary mb-4">Provide any specific focus areas, or leave blank to generate a comprehensive suite based on the AI analysis.</p>
        <div className="flex gap-4">
          <input
            type="text"
            className="flex-1 p-3 bg-bg-subtle border border-border-default text-text-primary placeholder-text-tertiary rounded-lg outline-none focus:ring-2 focus:ring-accent"
            placeholder="e.g. Focus heavily on negative test cases for the checkout flow..."
            value={prompt}
            onChange={e => setPrompt(e.target.value)}
            disabled={generating}
          />
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="bg-accent hover:opacity-95 text-white px-6 py-3 rounded-lg flex items-center gap-2 font-medium disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer shadow-md shadow-indigo-600/10"
          >
            {generating ? <Activity size={16} className="animate-spin" /> : <Plus size={16} />}
            {generating ? 'Generating...' : 'Generate Suite'}
          </button>
        </div>
      </div>

      {/* Main suites section */}
      <div className="space-y-8 mb-8">
        {plans.length === 0 ? (
          <div className="text-center p-12 bg-bg-subtle border border-dashed border-border-default rounded-xl text-text-secondary">
            No test suites generated yet.
          </div>
        ) : (
          plans.map(plan => (
            <div key={plan.id} className="bg-bg-surface border border-border-light rounded-xl overflow-hidden shadow-sm">
              <div className="bg-bg-subtle p-4 border-b border-border-light flex justify-between items-center">
                <div>
                  <h3 className="font-semibold text-lg text-text-primary">{plan.suite_type} Suite</h3>
                  <p className="text-xs text-text-tertiary">Generated: {new Date(plan.generated_at).toLocaleString()}</p>
                </div>
                <div className="flex gap-2">
                  <span className="bg-bg-surface border border-border-default px-3 py-1 rounded text-sm font-medium text-text-secondary">
                    {plan.test_cases?.length || 0} Test Cases
                  </span>
                  <button 
                    onClick={() => router.push(`/projects/${id}/run`)}
                    className="bg-accent hover:opacity-95 text-white px-4 py-1.5 rounded flex items-center gap-2 text-xs font-semibold cursor-pointer shadow-sm transition-colors"
                  >
                    <Play size={12} /> Run Dashboard
                  </button>
                </div>
              </div>
              
              <div className="p-0">
                <table className="w-full text-sm text-left">
                  <thead className="bg-bg-subtle border-b border-border-light text-text-secondary">
                    <tr>
                      <th className="p-4 font-semibold w-1/3 text-text-secondary border-b border-border-light">Title</th>
                      <th className="p-4 font-semibold text-text-secondary border-b border-border-light">Description</th>
                      <th className="p-4 font-semibold w-24 text-text-secondary border-b border-border-light">Priority</th>
                      <th className="p-4 font-semibold w-28 text-text-secondary border-b border-border-light">Workflow</th>
                      <th className="p-4 font-semibold w-32 text-right text-text-secondary border-b border-border-light">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plan.test_cases?.map((tc: any) => (
                      <tr key={tc.id} className="border-b border-border-light hover:bg-bg-hover transition-colors">
                        <td className="p-4 font-medium text-text-primary">{tc.title}</td>
                        <td className="p-4 text-text-secondary">{tc.description}</td>
                        <td className="p-4">
                          <span className={`px-2 py-1 rounded text-xs capitalize ${
                            tc.priority === 'high' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                            tc.priority === 'medium' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'bg-bg-subtle text-text-tertiary border border-border-light'
                          }`}>
                            {tc.priority}
                          </span>
                        </td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold border ${
                            tc.workflow_status === 'approved' 
                              ? 'bg-pass-bg text-pass border-pass-border' 
                              : 'bg-warn-bg text-warn border-warn-border'
                          }`}>
                            {tc.workflow_status || 'draft'}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <button 
                            onClick={() => router.push(`/projects/${id}/workflow/${tc.id}`)}
                            className="text-accent hover:text-indigo-400 inline-flex items-center justify-end gap-1 text-xs font-semibold cursor-pointer"
                          >
                            <Settings2 size={14} /> Design Workflow
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))
        )}
      </div>

      {/* NEW: Approved Test Cases Table */}
      <div className="bg-bg-surface border border-border-light rounded-xl overflow-hidden shadow-sm">
        <div className="bg-pass-bg p-4 border-b border-border-light flex justify-between items-center">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="text-pass" size={20} />
            <div>
              <h3 className="font-semibold text-lg text-pass">Approved Test Cases</h3>
              <p className="text-xs text-text-secondary mt-0.5">Only approved test cases are eligible for execution runs.</p>
            </div>
          </div>
          {approvedCases.length > 0 && (
            <button 
              onClick={() => router.push(`/projects/${id}/run`)}
              className="bg-pass hover:opacity-95 text-white px-4 py-1.5 rounded flex items-center gap-2 text-xs font-semibold cursor-pointer shadow-sm transition-colors"
            >
              <Play size={12} /> Go to Run Dashboard
            </button>
          )}
        </div>

        <div className="p-0">
          {approvedCases.length === 0 ? (
            <div className="text-center py-12 px-6 flex flex-col items-center justify-center text-text-secondary">
              <AlertCircle size={28} className="text-warn mb-2" />
              <p className="text-sm font-medium text-text-primary">No approved test cases available yet.</p>
              <p className="text-xs text-text-tertiary mt-1 max-w-md">
                Click "Design Workflow" on any draft test case above, complete its visual flow steps, and click "Approve Workflow" to enable running it.
              </p>
            </div>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="bg-bg-subtle border-b border-border-light text-text-secondary">
                <tr>
                  <th className="p-4 font-semibold w-1/4 text-text-secondary border-b border-border-light">Title</th>
                  <th className="p-4 font-semibold w-1/5 text-text-secondary border-b border-border-light">Suite Type</th>
                  <th className="p-4 font-semibold text-text-secondary border-b border-border-light">Description</th>
                  <th className="p-4 font-semibold w-24 text-text-secondary border-b border-border-light">Priority</th>
                  <th className="p-4 font-semibold w-32 text-right text-text-secondary border-b border-border-light">Actions</th>
                </tr>
              </thead>
              <tbody>
                {approvedCases.map((tc) => (
                  <tr key={tc.id} className="border-b border-border-light hover:bg-bg-hover transition-colors">
                    <td className="p-4 font-medium text-text-primary">{tc.title}</td>
                    <td className="p-4 text-xs font-medium text-text-secondary capitalize">{tc.suiteType}</td>
                    <td className="p-4 text-text-secondary">{tc.description}</td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded text-xs capitalize ${
                        tc.priority === 'high' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                        tc.priority === 'medium' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'bg-bg-subtle text-text-tertiary border border-border-light'
                      }`}>{tc.priority}</span>
                    </td>
                    <td className="p-4 text-right">
                      <button 
                        onClick={() => router.push(`/projects/${id}/workflow/${tc.id}`)}
                        className="text-accent hover:text-indigo-400 inline-flex items-center justify-end gap-1 text-xs font-semibold cursor-pointer"
                      >
                        <Settings2 size={14} /> View Workflow
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

    </div>
  );
}
