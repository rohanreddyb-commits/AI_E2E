'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useRunStore } from '@/lib/store';
import { getVisualFlow, saveVisualFlow, approveAndCompileFlow, startTestRunExecution, VisualFlowStep, getRun } from '@/lib/api';
import { Sidebar } from '@/components/Sidebar';
import { CopilotPanel } from '@/components/CopilotPanel';
import { 
  ArrowRight, Play, CheckCircle2, ChevronRight, 
  Trash2, Copy, Plus, Menu, Eye, Save, Code, 
  MousePointerClick, Type, HelpCircle, AlertTriangle, Loader2, Sparkles, MessageSquare, List 
} from 'lucide-react';

const BLOCK_TYPES = [
  { value: 'navigate', label: 'Navigate' },
  { value: 'click', label: 'Click' },
  { value: 'type', label: 'Type Input' },
  { value: 'verify', label: 'Verify/Assert' },
  { value: 'login', label: 'Auth Login' },
  { value: 'screenshot', label: 'Screenshot' },
  { value: 'wait', label: 'Wait (ms)' },
  { value: 'custom_ai', label: 'AI Step' },
];

export default function FlowBuilderPage() {
  const params = useParams();
  const router = useRouter();
  const flowId = params.flowId as string;

  const { runId, flows, setFlows } = useRunStore();

  const [activeFlow, setActiveFlow] = useState<any>(null);
  const [steps, setSteps] = useState<VisualFlowStep[]>([]);
  const [activeTab, setActiveTab] = useState<'copilot' | 'elements'>('copilot');
  const [selectedNodeIndex, setSelectedNodeIndex] = useState<number | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [compiling, setCompiling] = useState(false);
  const [compiledCode, setCompiledCode] = useState<string | null>(null);
  const [showCodePreview, setShowCodePreview] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const discoveryModel = useRunStore((state) => state.discoveryModel);
  const interactiveElements = (discoveryModel?.interactiveElements || {}) as any;

  useEffect(() => {
    async function loadFlow() {
      if (!flowId) return;
      setLoading(true);
      setError(null);
      try {
        const flowData = await getVisualFlow(flowId);
        setActiveFlow(flowData);
        setSteps(flowData.steps || []);
        
        // Populate sibling flows in Zustand store for this run
        const targetRunId = flowData.run_id || runId;
        if (targetRunId) {
          const runDetails = await getRun(targetRunId);
          if (runDetails.flows) {
            setFlows(runDetails.flows);
          }
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load flow steps');
      } finally {
        setLoading(false);
      }
    }
    loadFlow();
  }, [flowId, runId, setFlows]);

  // Handle updates from Copilot sidebar
  const handleFlowUpdateFromCopilot = (updatedSteps: any[]) => {
    setSteps(updatedSteps);
  };

  const handleNewFlowCreatedFromCopilot = (newFlow: any) => {
    setFlows([...flows, newFlow]);
    router.push(`/flow-builder/${newFlow.id}`);
  };

  // Drag and drop mechanics
  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    const list = [...steps];
    const draggedItem = list[draggedIndex];
    list.splice(draggedIndex, 1);
    list.splice(index, 0, draggedItem);
    
    setSteps(list.map((s, idx) => ({ ...s, order_index: idx })));
    setDraggedIndex(index);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  // Node operations
  const handleUpdateStep = (index: number, fields: Partial<VisualFlowStep>) => {
    const updated = [...steps];
    updated[index] = { ...updated[index], ...fields };
    setSteps(updated);
  };

  const handleDeleteStep = (index: number) => {
    const updated = steps.filter((_, idx) => idx !== index)
      .map((item, idx) => ({ ...item, order_index: idx }));
    setSteps(updated);
    if (selectedNodeIndex === index) setSelectedNodeIndex(null);
  };

  const handleDuplicateStep = (index: number) => {
    const source = steps[index];
    const duplicate: VisualFlowStep = {
      ...source,
      id: `dup_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      description: `${source.description} (Copy)`,
    };
    const updated = [...steps];
    updated.splice(index + 1, 0, duplicate);
    setSteps(updated.map((item, idx) => ({ ...item, order_index: idx })));
  };

  const handleInsertStep = (index: number) => {
    const newStep: VisualFlowStep = {
      id: `new_${Date.now()}`,
      flowId: flowId,
      block_type: 'click',
      description: 'New interactive click node',
      target_selector: '',
      value: '',
      assertion: '',
      order_index: index + 1
    };
    const updated = [...steps];
    updated.splice(index + 1, 0, newStep);
    setSteps(updated.map((item, idx) => ({ ...item, order_index: idx })));
    setSelectedNodeIndex(index + 1);
  };

  const handleSaveFlow = async () => {
    if (!activeFlow) return;
    setSaving(true);
    setError(null);
    try {
      await saveVisualFlow(flowId, activeFlow.name, activeFlow.description, steps);
    } catch (err: any) {
      setError(err.message || 'Failed to save flow steps');
    } finally {
      setSaving(false);
    }
  };

  const handleApproveAndCompile = async () => {
    if (!activeFlow) return;
    setCompiling(true);
    setError(null);
    try {
      await saveVisualFlow(flowId, activeFlow.name, activeFlow.description, steps);
      const res = await approveAndCompileFlow(flowId);
      setCompiledCode(res.playwrightCode);
      setShowCodePreview(true);
      setActiveFlow((prev: any) => ({ ...prev, status: 'approved' }));
    } catch (err: any) {
      setError(err.message || 'Failed to compile spec code');
    } finally {
      setCompiling(false);
    }
  };

  const handleTriggerRun = async () => {
    if (!runId) return;
    try {
      await startTestRunExecution(runId, 1200);
      router.push(`/run/${runId}`);
    } catch (err: any) {
      setError(err.message || 'Failed to execute run');
    }
  };

  const getNodeColor = (type: string) => {
    switch (type) {
      case 'navigate':
        return 'border-[#3b82f6] hover:shadow-[#3b82f6]/10'; // Blue start
      case 'verify':
        return 'border-[#16a34a] hover:shadow-[#16a34a]/10'; // Green assert
      case 'screenshot':
        return 'border-[#9333ea] hover:shadow-[#9333ea]/10'; // Purple diagnostics
      case 'wait':
      case 'javascript':
        return 'border-[#d97706] hover:shadow-[#d97706]/10'; // Amber logic
      default:
        return 'border-[#6366f1] hover:shadow-[#6366f1]/10'; // Indigo action
    }
  };

  const getNodeHeaderClass = (type: string) => {
    switch (type) {
      case 'navigate':
        return 'bg-[#e0f2fe] text-[#0369a1]';
      case 'verify':
        return 'bg-[#dcfce7] text-[#15803d]';
      case 'screenshot':
        return 'bg-[#f3e8ff] text-[#6b21a8]';
      case 'wait':
      case 'javascript':
        return 'bg-[#fef3c7] text-[#b45309]';
      default:
        return 'bg-[#e0e7ff] text-[#4338ca]';
    }
  };

  if (loading) {
    return (
      <div className="bg-[#f9f9f8] min-h-screen text-[#111110] flex items-center justify-center font-sans">
        <Loader2 className="w-8 h-8 text-[#4f46e5] animate-spin" />
      </div>
    );
  }

  return (
    <div className="bg-[#f9f9f8] text-[#111110] min-h-screen flex font-sans overflow-hidden h-screen select-none">
      {/* SIDEBAR */}
      <Sidebar runId={runId || ''} variant="planner" />

      {/* MAIN editor pane */}
      <main className="ml-[220px] flex-1 flex flex-col min-w-0 h-full relative">
        
        {/* Editor Top Bar */}
        <header className="h-[52px] bg-white border-b border-[#e8e8e5] flex items-center justify-between px-6 flex-none z-10">
          <div className="flex items-center gap-4 min-w-0">
            <input 
              type="text"
              value={activeFlow?.name || ''}
              onChange={(e) => setActiveFlow({ ...activeFlow, name: e.target.value })}
              className="font-bold text-[15px] bg-transparent border-none outline-none focus:border-b border-[#d4d4d0] py-0.5 truncate"
            />
            <span className={`text-[10px] px-2 py-0.5 rounded font-semibold border ${
              activeFlow?.status === 'approved' 
                ? 'bg-green-50 text-green-700 border-green-200' 
                : 'bg-amber-50 text-amber-700 border-amber-200'
            }`}>
              {activeFlow?.status?.toUpperCase()}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleSaveFlow}
              disabled={saving}
              className="h-[34px] px-3.5 border border-[#d4d4d0] hover:bg-[#f4f4f3] rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Save Draft'}
            </button>
            <button
              onClick={handleApproveAndCompile}
              disabled={compiling}
              className="h-[34px] px-3.5 bg-[#4f46e5] hover:bg-[#4338ca] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {compiling ? 'Compiling...' : 'Approve & Compile'}
            </button>
            {activeFlow?.status === 'approved' && (
              <button
                onClick={handleTriggerRun}
                className="h-[34px] px-3.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Play className="w-3.5 h-3.5" />
                Run Automation
              </button>
            )}
          </div>
        </header>

        {/* Workflow playground canvas (n8n dot-grid style) */}
        <div className="flex-1 flex overflow-hidden relative">
          
          {/* LEFT PANEL: Workflows Selector */}
          <aside className="w-[220px] border-r border-[#e8e8e5] bg-white flex flex-col overflow-hidden h-full flex-none">
            <div className="p-4 border-b border-[#e8e8e5] flex-none">
              <h3 className="font-bold text-[10px] uppercase tracking-wider text-[#6b6b69]">Scenarios in this Run</h3>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {flows.map((f) => (
                <button
                  key={f.id}
                  onClick={() => router.push(`/flow-builder/${f.id}`)}
                  className={`w-full text-left p-3 rounded-lg border text-xs font-semibold flex flex-col gap-1 transition-colors cursor-pointer ${
                    f.id === flowId 
                      ? 'bg-[#eef2ff] border-[#c7d2fe] text-[#4338ca]' 
                      : 'border-[#e8e8e5] bg-[#f9f9f8] hover:bg-[#f4f4f3] text-[#6b6b69]'
                  }`}
                >
                  <span className="truncate block w-full text-left">{f.name}</span>
                  <span className={`text-[9px] uppercase px-1.5 py-0.5 rounded font-bold self-start ${
                    f.status === 'approved' 
                      ? 'bg-green-50 text-green-700 border border-green-200' 
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}>
                    {f.status}
                  </span>
                </button>
              ))}
            </div>
          </aside>

          {/* n8n-style Canvas Wrapper (70%) */}
          <div 
            className="flex-1 relative overflow-auto p-12 max-h-full cursor-grab active:cursor-grabbing"
            style={{
              backgroundImage: 'radial-gradient(#d4d4d0 1px, transparent 1px)',
              backgroundSize: '20px 20px',
              backgroundColor: '#f9f9f8'
            }}
          >
            {error && <div className="absolute top-4 left-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-xs z-25">{error}</div>}

            {/* Vertical Nodes Flex Container */}
            <div className="flex flex-col items-center gap-12 py-12 relative w-[230px] mx-auto min-h-max">
              
              {/* Spline Connections Layer */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
                {steps.map((_, index) => {
                  if (index === steps.length - 1) return null;
                  
                  // Calculate coordinates for vertical splines down the middle
                  const x1 = 115;
                  const y1 = index * 138 + 90; // Node height is 90
                  const x2 = 115;
                  const y2 = (index + 1) * 138;
                  
                  return (
                    <g key={index}>
                      <path 
                        d={`M ${x1} ${y1} C ${x1} ${y1 + 18}, ${x2} ${y2 - 18}, ${x2} ${y2}`} 
                        fill="transparent" 
                        stroke="#b0b0aa" 
                        strokeWidth="2" 
                        strokeDasharray="4"
                      />
                    </g>
                  );
                })}
              </svg>

              {/* Node Cards */}
              {steps.map((step, index) => (
                <div 
                  key={step.id} 
                  className="relative z-10 flex flex-col items-center"
                  onDragOver={(e) => handleDragOver(e, index)}
                >
                  {/* Visual Node Card */}
                  <div
                    draggable
                    onDragStart={() => handleDragStart(index)}
                    onDragEnd={handleDragEnd}
                    onClick={() => setSelectedNodeIndex(index)}
                    className={`w-[230px] h-[90px] bg-white border-2 rounded-xl overflow-hidden shadow-2xs hover:shadow-md hover:scale-102 transition-all cursor-pointer relative ${getNodeColor(step.block_type)} ${
                      selectedNodeIndex === index ? 'ring-2 ring-[#4f46e5] border-[#4f46e5]' : ''
                    }`}
                  >
                    {/* Top connection handle */}
                    <span className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1.5 w-3 h-3 bg-white border border-[#b0b0aa] rounded-full z-15"></span>
                    
                    {/* Header */}
                    <div className={`px-3 py-2 flex items-center justify-between text-[11px] font-bold ${getNodeHeaderClass(step.block_type)}`}>
                      <span className="uppercase tracking-wide">{step.block_type}</span>
                      <span className="text-[10px] text-[#6b6b69]">#{index + 1}</span>
                    </div>

                    {/* Node Description content */}
                    <div className="p-3 space-y-2">
                      <p className="text-xs font-semibold text-[#111110] leading-snug line-clamp-2">
                        {step.description}
                      </p>
                      
                      {step.target_selector && (
                        <div className="bg-[#f4f4f3] p-1 rounded text-[9px] font-mono text-[#6b6b69] truncate">
                          Selector: {step.target_selector}
                        </div>
                      )}
                    </div>

                    {/* Bottom connection handle */}
                    <span className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1.5 w-3 h-3 bg-white border border-[#b0b0aa] rounded-full z-15"></span>
                  </div>

                  {/* Intermediate connection inline hover "+" button */}
                  {index < steps.length - 1 && (
                    <div className="absolute bottom-[-36px] left-1/2 -translate-x-1/2 z-20 opacity-0 hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => handleInsertStep(index)}
                        className="bg-white border border-[#d4d4d0] hover:bg-[#4f46e5] hover:text-white rounded-full w-6 h-6 flex items-center justify-center transition-colors shadow-2xs cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ))}

              {/* Empty Node State */}
              {steps.length === 0 && (
                <div className="mx-auto text-center border border-dashed border-[#d4d4d0] rounded-xl p-8 bg-white flex flex-col items-center gap-4">
                  <p className="text-xs text-[#6b6b69]">No nodes in this visual flow yet.</p>
                  <button
                    onClick={() => handleInsertStep(-1)}
                    className="px-4 py-2 bg-[#4f46e5] text-white rounded-lg text-xs font-semibold hover:bg-[#4338ca] transition-all flex items-center gap-1.5 shadow-sm"
                  >
                    <Plus className="w-4 h-4" /> Add Start Node
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Node Editor Side Drawer Panel (Only pops open when node is clicked) */}
          {selectedNodeIndex !== null && steps[selectedNodeIndex] && (
            <div className="absolute left-6 top-6 bg-white border border-[#e8e8e5] rounded-xl shadow-2xl w-[320px] p-5 space-y-4 z-30 animate-scale-in">
              <div className="flex justify-between items-center border-b border-[#e8e8e5] pb-2">
                <h4 className="font-bold text-xs uppercase tracking-wider text-[#6b6b69]">Configure Node #{selectedNodeIndex + 1}</h4>
                <button
                  onClick={() => setSelectedNodeIndex(null)}
                  className="text-xs text-[#9b9b98] hover:text-[#111110] font-semibold"
                >
                  Close
                </button>
              </div>

              <div className="space-y-3.5 text-xs">
                <div>
                  <label className="text-[10px] text-[#9b9b98] block uppercase mb-1 font-semibold">Block Type</label>
                  <select
                    value={steps[selectedNodeIndex].block_type}
                    onChange={(e) => handleUpdateStep(selectedNodeIndex, { block_type: e.target.value })}
                    className="w-full bg-[#f4f4f3] border border-[#d4d4d0] rounded-lg p-2 focus:outline-none"
                  >
                    {BLOCK_TYPES.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] text-[#9b9b98] block uppercase mb-1 font-semibold">Node Description</label>
                  <input
                    type="text"
                    value={steps[selectedNodeIndex].description}
                    onChange={(e) => handleUpdateStep(selectedNodeIndex, { description: e.target.value })}
                    className="w-full border border-[#d4d4d0] rounded-lg p-2 focus:outline-none focus:border-[#4f46e5]"
                  />
                </div>

                {/* Selective inputs */}
                {steps[selectedNodeIndex].block_type === 'navigate' && (
                  <div>
                    <label className="text-[10px] text-[#9b9b98] block uppercase mb-1 font-semibold">Target URL</label>
                    <input
                      type="text"
                      value={steps[selectedNodeIndex].value || ''}
                      onChange={(e) => handleUpdateStep(selectedNodeIndex, { value: e.target.value })}
                      className="w-full border border-[#d4d4d0] rounded-lg p-2 focus:outline-none"
                      placeholder="https://..."
                    />
                  </div>
                )}

                {(steps[selectedNodeIndex].block_type === 'click' || steps[selectedNodeIndex].block_type === 'type' || steps[selectedNodeIndex].block_type === 'verify') && (
                  <div>
                    <label className="text-[10px] text-[#9b9b98] block uppercase mb-1 font-semibold">Selector (id/class/aria)</label>
                    <input
                      type="text"
                      value={steps[selectedNodeIndex].target_selector || ''}
                      onChange={(e) => handleUpdateStep(selectedNodeIndex, { target_selector: e.target.value })}
                      className="w-full border border-[#d4d4d0] rounded-lg p-2 focus:outline-none"
                      placeholder="#search-bar"
                    />
                  </div>
                )}

                {steps[selectedNodeIndex].block_type === 'type' && (
                  <div>
                    <label className="text-[10px] text-[#9b9b98] block uppercase mb-1 font-semibold">Typed Text</label>
                    <input
                      type="text"
                      value={steps[selectedNodeIndex].value || ''}
                      onChange={(e) => handleUpdateStep(selectedNodeIndex, { value: e.target.value })}
                      className="w-full border border-[#d4d4d0] rounded-lg p-2 focus:outline-none"
                    />
                  </div>
                )}

                {steps[selectedNodeIndex].block_type === 'verify' && (
                  <div>
                    <label className="text-[10px] text-[#9b9b98] block uppercase mb-1 font-semibold">Verify Condition</label>
                    <input
                      type="text"
                      value={steps[selectedNodeIndex].assertion || ''}
                      onChange={(e) => handleUpdateStep(selectedNodeIndex, { assertion: e.target.value })}
                      className="w-full border border-[#d4d4d0] rounded-lg p-2 focus:outline-none"
                      placeholder="visible, or expected text contents"
                    />
                  </div>
                )}

                {steps[selectedNodeIndex].block_type === 'wait' && (
                  <div>
                    <label className="text-[10px] text-[#9b9b98] block uppercase mb-1 font-semibold">Delay in milliseconds</label>
                    <input
                      type="number"
                      value={steps[selectedNodeIndex].value || ''}
                      onChange={(e) => handleUpdateStep(selectedNodeIndex, { value: e.target.value })}
                      className="w-full border border-[#d4d4d0] rounded-lg p-2 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div className="border-t border-[#e8e8e5] pt-3 flex justify-between">
                <button
                  onClick={() => handleDuplicateStep(selectedNodeIndex)}
                  className="px-2.5 py-1.5 border border-[#d4d4d0] hover:bg-[#f4f4f3] rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" /> Duplicate
                </button>
                <button
                  onClick={() => handleDeleteStep(selectedNodeIndex)}
                  className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          )}

          {/* Tabbed Side panel (30%): Tab 1: AI Copilot Assistant / Tab 2: Discovered Sitemap selectors */}
          <section className="w-[320px] bg-white border-l border-[#e8e8e5] flex flex-col overflow-hidden h-full flex-none z-10 shadow-lg">
            
            {/* Tabs Header */}
            <div className="flex border-b border-[#e8e8e5] bg-[#f9f9f8] flex-none">
              <button
                onClick={() => setActiveTab('copilot')}
                className={`flex-1 py-3 text-xs font-bold flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
                  activeTab === 'copilot'
                    ? 'border-[#4f46e5] text-[#4f46e5] bg-white'
                    : 'border-transparent text-[#6b6b69] hover:text-[#111110]'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" /> AI Copilot
              </button>
              <button
                onClick={() => setActiveTab('elements')}
                className={`flex-1 py-3 text-xs font-bold flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
                  activeTab === 'elements'
                    ? 'border-[#4f46e5] text-[#4f46e5] bg-white'
                    : 'border-transparent text-[#6b6b69] hover:text-[#111110]'
                }`}
              >
                <List className="w-3.5 h-3.5" /> Sitemap Tags
              </button>
            </div>

            {/* Sidebar content details */}
            <div className="flex-1 overflow-y-auto">
              {activeTab === 'copilot' ? (
                <CopilotPanel 
                  flowId={flowId} 
                  onFlowUpdate={handleFlowUpdateFromCopilot}
                  onNewFlowCreated={handleNewFlowCreatedFromCopilot}
                />
              ) : (
                <div className="p-4 space-y-4">
                  {/* Interactive Buttons */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold text-[#111110] flex items-center gap-1">
                      <span className="w-1.5 h-1.5 bg-[#4f46e5] rounded-full"></span> Discovered Buttons ({interactiveElements.buttons?.length || 0})
                    </h4>
                    <div className="space-y-1 text-xs">
                      {interactiveElements.buttons?.slice(0, 10).map((el: any) => (
                        <div 
                          key={el.id} 
                          onClick={() => {
                            navigator.clipboard.writeText(el.id);
                            alert(`Copied selector: ${el.id}`);
                          }}
                          className="p-2.5 border border-[#e8e8e5] bg-[#f9f9f8] rounded-lg cursor-pointer hover:border-[#4f46e5]/40 hover:bg-[#4f46e5]/5 truncate"
                          title="Click to copy selector"
                        >
                          <span className="font-semibold">{el.text || 'Unnamed button'}</span>
                          <p className="text-[9px] text-[#9b9b98] font-mono mt-0.5 truncate">{el.id}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Forms input tags */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold text-[#111110] flex items-center gap-1">
                      <span className="w-1.5 h-1.5 bg-[#4f46e5] rounded-full"></span> Discovered Inputs ({interactiveElements.forms?.length || 0})
                    </h4>
                    <div className="space-y-1 text-xs">
                      {interactiveElements.forms?.slice(0, 10).map((el: any) => (
                        <div 
                          key={el.id} 
                          onClick={() => {
                            navigator.clipboard.writeText(el.id);
                            alert(`Copied selector: ${el.id}`);
                          }}
                          className="p-2.5 border border-[#e8e8e5] bg-[#f9f9f8] rounded-lg cursor-pointer hover:border-[#4f46e5]/40 hover:bg-[#4f46e5]/5 truncate"
                          title="Click to copy selector"
                        >
                          <span className="font-semibold">{el.text || el.role}</span>
                          <p className="text-[9px] text-[#9b9b98] font-mono mt-0.5 truncate">{el.id}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Compiled Code preview Drawer */}
      {showCodePreview && (
        <div className="fixed inset-0 z-50 bg-[#111110]/30 backdrop-blur-xs flex justify-end">
          <div className="w-[520px] bg-white h-full border-l border-[#e8e8e5] flex flex-col p-6 shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#e8e8e5] pb-4 flex-none">
              <div className="space-y-1">
                <h3 className="font-bold text-sm">Playwright Code Generated</h3>
                <p className="text-[10px] text-[#6b6b69]">Compiled successfully from your visual nodes.</p>
              </div>
              <button
                onClick={() => setShowCodePreview(false)}
                className="p-1 hover:bg-[#f4f4f3] rounded text-[#6b6b69] hover:text-[#111110] font-semibold"
              >
                Close
              </button>
            </div>

            <div className="flex-1 bg-[#f4f4f3] border border-[#e8e8e5] rounded-lg mt-4 p-4 font-mono text-xs overflow-auto">
              <pre>{compiledCode}</pre>
            </div>

            <div className="pt-4 flex justify-end flex-none">
              <button
                onClick={handleTriggerRun}
                className="h-10 px-5 bg-[#4f46e5] text-white hover:bg-[#4338ca] text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Play className="w-4 h-4" /> Run Compiled Test
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
