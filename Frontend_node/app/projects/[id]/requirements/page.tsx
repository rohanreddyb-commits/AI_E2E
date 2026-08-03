'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getRequirements, uploadRequirements, analyzeRequirements, uploadRequirementDocument } from '@/lib/api';
import { FileText, Upload, BrainCircuit, Activity, File as FileIcon, CheckCircle2, XCircle } from 'lucide-react';

const ACCEPTED_EXTENSIONS = ['.pdf', '.docx', '.txt', '.md'];

export default function RequirementsPage() {
  const { id } = useParams();
  const router = useRouter();
  const [reqs, setReqs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [textContent, setTextContent] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState<Record<string, 'uploading' | 'done' | 'failed'>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (typeof id !== 'string') return;
    getRequirements(id)
      .then(setReqs)
      .catch(e => console.error('Failed to load reqs', e))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSave = async () => {
    if (!textContent.trim() || typeof id !== 'string') return;
    setLoading(true);
    try {
      await uploadRequirements(id, textContent);
      const updated = await getRequirements(id);
      setReqs(updated);
      setTextContent('');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFiles = async (files: FileList | File[]) => {
    if (typeof id !== 'string') return;
    for (const file of Array.from(files)) {
      const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
      if (!ACCEPTED_EXTENSIONS.includes(ext)) {
        setError(`Unsupported file type: ${file.name}. Supported: ${ACCEPTED_EXTENSIONS.join(', ')}`);
        continue;
      }
      setUploadingFiles(prev => ({ ...prev, [file.name]: 'uploading' }));
      try {
        await uploadRequirementDocument(id, file);
        setUploadingFiles(prev => ({ ...prev, [file.name]: 'done' }));
        const updated = await getRequirements(id);
        setReqs(updated);
      } catch (err: any) {
        setUploadingFiles(prev => ({ ...prev, [file.name]: 'failed' }));
        setError(err.message || `Failed to upload ${file.name}`);
      }
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files.length > 0) handleFiles(e.dataTransfer.files);
  };

  const handleAnalyze = async () => {
    if (typeof id !== 'string') return;
    setAnalyzing(true);
    try {
      await analyzeRequirements(id);
      router.push(`/projects/${id}/analysis`);
    } catch (err: any) {
      setError(err.message);
      setAnalyzing(false);
    }
  };

  if (loading && reqs.length === 0) {
    return <div className="p-8 text-text-secondary flex items-center gap-2"><Activity size={16} className="animate-spin" /> Loading requirements...</div>;
  }

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-bg-page">
      <header className="mb-8 flex justify-between items-end border-b border-border-light pb-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2 text-text-primary">
            <FileText className="text-text-secondary" /> Requirements
          </h1>
          <p className="text-text-secondary mt-1">Provide product requirements to generate the Application Understanding Model.</p>
        </div>
        <button 
          onClick={handleAnalyze}
          disabled={reqs.length === 0 || analyzing}
          className="bg-primary-container text-white px-4 py-2 rounded-lg flex items-center gap-2 font-medium disabled:opacity-50 hover:bg-primary transition-colors cursor-pointer"
        >
          {analyzing ? <Activity size={16} className="animate-spin" /> : <BrainCircuit size={16} />}
          {analyzing ? 'Analyzing...' : 'Analyze with AI'}
        </button>
      </header>

      {error && <div className="bg-fail-bg text-fail p-4 rounded-lg mb-6">{error}</div>}

      <div className="grid grid-cols-3 gap-8">
        <div className="col-span-2 space-y-6">
          <div className="bg-bg-surface border border-border-light rounded-xl p-6">
            <h3 className="text-lg font-semibold mb-4 text-text-primary">Add Requirements</h3>
            <textarea
              className="w-full h-64 p-4 bg-bg-subtle text-text-primary border border-border-default rounded-lg outline-none resize-y mb-4 focus:ring-2 focus:ring-accent"
              placeholder="Paste user stories, acceptance criteria, or PRDs here..."
              value={textContent}
              onChange={e => setTextContent(e.target.value)}
            />
            <div className="flex justify-end">
              <button
                onClick={handleSave}
                disabled={!textContent.trim() || loading}
                className="bg-accent text-white px-4 py-2 rounded-lg flex items-center gap-2 font-medium disabled:opacity-50 hover:bg-indigo-500 transition-colors cursor-pointer"
              >
                <Upload size={16} /> Save Document
              </button>
            </div>
          </div>

          <div
            className={`bg-bg-surface border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer ${
              isDragging ? 'border-accent bg-accent-light' : 'border-border-default hover:border-accent/50'
            }`}
            onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={ACCEPTED_EXTENSIONS.join(',')}
              className="hidden"
              onChange={e => e.target.files && handleFiles(e.target.files)}
            />
            <Upload className="mx-auto text-text-tertiary mb-3" size={28} />
            <p className="text-sm font-medium text-text-primary">Drag & drop requirement documents here</p>
            <p className="text-xs text-text-tertiary mt-1">Supports PDF, DOCX, TXT, MD — or click to browse</p>

            {Object.keys(uploadingFiles).length > 0 && (
              <div className="mt-4 space-y-1.5 text-left max-w-sm mx-auto">
                {Object.entries(uploadingFiles).map(([name, status]) => (
                  <div key={name} className="flex items-center gap-2 text-xs bg-bg-subtle border border-border-default rounded-lg px-3 py-1.5">
                    {status === 'uploading' && <Activity size={12} className="animate-spin text-accent shrink-0" />}
                    {status === 'done' && <CheckCircle2 size={12} className="text-emerald-500 shrink-0" />}
                    {status === 'failed' && <XCircle size={12} className="text-fail shrink-0" />}
                    <span className="truncate text-text-secondary">{name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="col-span-1">
          <div className="bg-bg-surface border border-border-light rounded-xl p-6 h-full">
            <h3 className="text-lg font-semibold mb-4 text-text-primary">Saved Documents</h3>
            {reqs.length === 0 ? (
              <p className="text-sm text-text-tertiary text-center py-8">No documents uploaded yet.</p>
            ) : (
              <div className="space-y-3">
                {reqs.map(r => (
                  <div key={r.id} className="p-3 bg-bg-subtle border border-border-default rounded-lg flex flex-col gap-1">
                    <div className="flex items-center gap-2 text-sm font-medium text-text-primary">
                      {r.source_type === 'pdf' || r.source_type === 'docx' ? (
                        <FileIcon size={14} className="text-accent" />
                      ) : (
                        <FileText size={14} className="text-accent" />
                      )}
                      {r.original_filename || `Document (${r.source_type || 'text'})`}
                    </div>
                    <p className="text-xs text-text-secondary truncate">{r.raw_content}</p>
                    <div className="text-xs text-text-tertiary mt-2">
                      {new Date(r.created_at).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
