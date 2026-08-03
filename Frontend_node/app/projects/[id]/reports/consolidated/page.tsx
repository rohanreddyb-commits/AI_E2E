'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { getReports, API_BASE_URL } from '@/lib/api';
import { FileBarChart2, Activity, CheckCircle, AlertTriangle, XCircle, Download } from 'lucide-react';

export default function ConsolidatedReportsPage() {
  const { id } = useParams();
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof id !== 'string') return;
    getReports(id)
      .then(data => setReports(data || []))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  const isPassedStatus = (status?: string) => ['passed', 'completed', 'success'].includes((status || '').toLowerCase());

  if (loading) {
    return <div className="p-8 flex items-center gap-2"><Activity className="animate-spin text-text-secondary" /> Loading reports...</div>;
  }

  const passedCount = reports.filter(r => isPassedStatus(r.overall_status)).length;
  const failedCount = reports.filter(r => !isPassedStatus(r.overall_status)).length;

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-bg-page">
      <header className="mb-8 border-b border-border-light pb-4">
        <h1 className="text-2xl font-bold flex items-center gap-2 text-text-primary">
          <FileBarChart2 className="text-text-secondary" /> Consolidated Reports
        </h1>
        <p className="text-text-secondary mt-1">Aggregated QA results across all test executions.</p>
      </header>

      {error && <div className="bg-fail-bg text-fail p-4 rounded-lg mb-6">{error}</div>}

      <div className="grid grid-cols-3 gap-6 mb-8">
        <div className="bg-bg-surface p-6 rounded-xl border border-border-light shadow-sm flex flex-col justify-center items-center">
          <h3 className="text-text-secondary font-medium mb-2">Total Reports</h3>
          <span className="text-4xl font-bold text-text-primary">{reports.length}</span>
        </div>
        <div className="bg-bg-surface p-6 rounded-xl border border-emerald-500/30 shadow-sm flex flex-col justify-center items-center">
          <h3 className="text-emerald-400 font-medium mb-2 flex items-center gap-2"><CheckCircle size={18} /> Passed</h3>
          <span className="text-4xl font-bold text-emerald-400">{passedCount}</span>
        </div>
        <div className="bg-bg-surface p-6 rounded-xl border border-fail/30 shadow-sm flex flex-col justify-center items-center">
          <h3 className="text-fail font-medium mb-2 flex items-center gap-2"><XCircle size={18} /> Failed</h3>
          <span className="text-4xl font-bold text-fail">{failedCount}</span>
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold mb-4 text-text-primary">Recent Executions</h2>
        {reports.length === 0 ? (
          <div className="text-center p-12 bg-bg-subtle border border-dashed border-border-default rounded-xl text-text-secondary">
            No reports generated yet. Execute some runs to see reports here.
          </div>
        ) : (
          reports.map(report => (
            <div key={report.id} className="bg-bg-surface border border-border-light rounded-xl p-5 shadow-sm">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h3 className="font-semibold text-lg text-text-primary">Report for Run: #{report.run_id.slice(-6).toUpperCase()}</h3>
                  <p className="text-sm text-text-secondary">Generated: {new Date(report.generated_at).toLocaleString()}</p>
                </div>
                <div className="flex items-center gap-3">
                  <a
                    href={`${API_BASE_URL}/api/runs/${report.run_id}/download-report`}
                    download={`report-${report.run_id}.html`}
                    className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Download size={14} /> HTML
                  </a>
                  <a
                    href={`${API_BASE_URL}/api/runs/${report.run_id}/export?format=pdf`}
                    download={`report-${report.run_id}.pdf`}
                    className="px-3.5 py-1.5 bg-zinc-700 hover:bg-zinc-600 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Download size={14} /> PDF
                  </a>
                  <a
                    href={`${API_BASE_URL}/api/runs/${report.run_id}/export?format=xlsx`}
                    download={`report-${report.run_id}.xlsx`}
                    className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Download size={14} /> Excel
                  </a>
                  <span className={`px-4 py-1 rounded-full text-sm font-bold uppercase tracking-wider border ${
                    isPassedStatus(report.overall_status) 
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                      : 'bg-red-500/10 border-red-500/20 text-red-400'
                  }`}>
                    {report.overall_status}
                  </span>
                </div>
              </div>

              {report.ai_insights && (
                <div className="bg-accent-light border border-accent-border p-4 rounded-lg mt-4 flex gap-3">
                  <Activity className="text-accent shrink-0 mt-0.5" size={20} />
                  <div>
                    <h4 className="font-semibold text-accent mb-1">AI Insights</h4>
                    <p className="text-sm text-text-secondary">{report.ai_insights}</p>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
