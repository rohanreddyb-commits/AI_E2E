// @ts-nocheck
'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { 
  generateVisualFlows, 
  getWorkflowByTestCase, 
  saveVisualFlow, 
  approveAndCompileFlow, 
  getTestCase 
} from '@/lib/api';
import { 
  Activity, CheckCircle, Save, Plus, ArrowLeft, Wand2, TerminalSquare, 
  Compass, Keyboard, MousePointerClick, CheckSquare, Camera, Clock, 
  Sparkles, AlertTriangle, PanelRightOpen, PanelRightClose,
  ChevronRight, ChevronLeft, Trash2
} from 'lucide-react';
import { CopilotPanel } from '@/components/CopilotPanel';

export default function WorkflowBuilder() {
  const { id, tcId } = useParams();
  const router = useRouter();
  const [workflow, setWorkflow] = useState<any>(null);
  const [testCase, setTestCase] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [compileResult, setCompileResult] = useState<string | null>(null);
  
  // Custom states for interactive canvas & copilot
  const [selectedNodeIndex, setSelectedNodeIndex] = useState<number | null>(null);
  const [isCopilotOpen, setIsCopilotOpen] = useState(true);
  const [connections, setConnections] = useState<any[]>([]);
  const [glowing, setGlowing] = useState(false);
  
  const canvasRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof id !== 'string' || typeof tcId !== 'string') return;
    loadWorkflow(tcId);
  }, [id, tcId]);

  // Recalculate connection coords when workflow or select status changes
  useEffect(() => {
    if (workflow) {
      const timer = setTimeout(() => {
        updateConnections();
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [workflow, selectedNodeIndex]);

  // Set up resize observer to dynamically update paths when window resizes
  useEffect(() => {
    const handleResize = () => {
      updateConnections();
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [workflow]);

  // Canvas scroll listener to update SVG connection lines in real-time
  useEffect(() => {
    const handleScroll = () => {
      updateConnections();
    };
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.addEventListener('scroll', handleScroll);
    }
    return () => {
      if (canvas) {
        canvas.removeEventListener('scroll', handleScroll);
      }
    };
  }, [workflow]);

  const loadWorkflow = async (testCaseId: string) => {
    try {
      const tcData = await getTestCase(testCaseId);
      setTestCase(tcData);
    } catch (e: any) {
      setError('Failed to load testcase: ' + e.message);
    }

    try {
      const data = await getWorkflowByTestCase(testCaseId);
      setWorkflow(data);
    } catch (e: any) {
      if (e.message.includes('404')) {
        setWorkflow(null); // No workflow exists yet
      } else {
        setError(e.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    if (typeof tcId !== 'string') return;
    setGenerating(true);
    setError(null);
    try {
      const data = await generateVisualFlows(tcId);
      setWorkflow(data);
      setGlowing(true);
      setTimeout(() => setGlowing(false), 2000);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!workflow) return;
    setSaving(true);
    try {
      await saveVisualFlow(workflow.id, workflow.blocks);
      alert('Saved successfully');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async () => {
    if (!workflow) return;
    try {
      const res = await approveAndCompileFlow(workflow.id);
      setWorkflow({ ...workflow, status: 'approved' });
      setCompileResult(res.playwrightCode || res.code);
    } catch (e: any) {
      setError(e.message);
    }
  };

  const updateConnections = () => {
    if (!workflow || !workflow.blocks || !canvasRef.current) return;
    
    const canvas = canvasRef.current;
    const canvasRect = canvas.getBoundingClientRect();
    const list: any[] = [];

    // 1. Port out from Trigger to Block 0
    const triggerOut = document.getElementById('port-out-trigger');
    const firstIn = document.getElementById('port-in-0');
    if (triggerOut && firstIn) {
      const outRect = triggerOut.getBoundingClientRect();
      const inRect = firstIn.getBoundingClientRect();
      list.push({
        from: {
          x: outRect.left + outRect.width / 2 - canvasRect.left + canvas.scrollLeft,
          y: outRect.top + outRect.height / 2 - canvasRect.top + canvas.scrollTop
        },
        to: {
          x: inRect.left + inRect.width / 2 - canvasRect.left + canvas.scrollLeft,
          y: inRect.top + inRect.height / 2 - canvasRect.top + canvas.scrollTop
        }
      });
    }

    // 2. Sequential block connectors
    for (let i = 0; i < workflow.blocks.length; i++) {
      const blockOut = document.getElementById(`port-out-${i}`);
      const nextPortId = i === workflow.blocks.length - 1 ? 'port-in-end' : `port-in-${i + 1}`;
      const blockIn = document.getElementById(nextPortId);

      if (blockOut && blockIn) {
        const outRect = blockOut.getBoundingClientRect();
        const inRect = blockIn.getBoundingClientRect();
        list.push({
          from: {
            x: outRect.left + outRect.width / 2 - canvasRect.left + canvas.scrollLeft,
            y: outRect.top + outRect.height / 2 - canvasRect.top + canvas.scrollTop
          },
          to: {
            x: inRect.left + inRect.width / 2 - canvasRect.left + canvas.scrollLeft,
            y: inRect.top + inRect.height / 2 - canvasRect.top + canvas.scrollTop
          }
        });
      }

      // 3. Custom AI sub-nodes
      if (workflow.blocks[i].block_type === 'custom_ai') {
        const portModel = document.getElementById(`port-model-${i}`);
        const portParser = document.getElementById(`port-parser-${i}`);
        const nodeModel = document.getElementById(`node-model-${i}`);
        const nodeParser = document.getElementById(`node-parser-${i}`);

        if (portModel && nodeModel) {
          const pmRect = portModel.getBoundingClientRect();
          const nmRect = nodeModel.getBoundingClientRect();
          list.push({
            from: {
              x: pmRect.left + pmRect.width / 2 - canvasRect.left + canvas.scrollLeft,
              y: pmRect.top + pmRect.height / 2 - canvasRect.top + canvas.scrollTop
            },
            to: {
              x: nmRect.left + nmRect.width / 2 - canvasRect.left + canvas.scrollLeft,
              y: nmRect.top - canvasRect.top + canvas.scrollTop
            },
            dashed: true
          });
        }

        if (portParser && nodeParser) {
          const ppRect = portParser.getBoundingClientRect();
          const npRect = nodeParser.getBoundingClientRect();
          list.push({
            from: {
              x: ppRect.left + ppRect.width / 2 - canvasRect.left + canvas.scrollLeft,
              y: ppRect.top + ppRect.height / 2 - canvasRect.top + canvas.scrollTop
            },
            to: {
              x: npRect.left + npRect.width / 2 - canvasRect.left + canvas.scrollLeft,
              y: npRect.top - canvasRect.top + canvas.scrollTop
            },
            dashed: true
          });
        }
      }
    }

    setConnections(list);
  };

  const getBezierPath = (from: { x: number; y: number }, to: { x: number; y: number }) => {
    const dx = Math.abs(to.x - from.x) * 0.5;
    return `M ${from.x} ${from.y} C ${from.x + dx} ${from.y}, ${to.x - dx} ${to.y}, ${to.x} ${to.y}`;
  };

  const getBlockIcon = (type: string) => {
    switch (type) {
      case 'navigate': return <Compass className="text-blue-400" size={18} />;
      case 'click': return <MousePointerClick className="text-amber-400" size={18} />;
      case 'type': return <Keyboard className="text-emerald-400" size={18} />;
      case 'verify': return <CheckSquare className="text-purple-400" size={18} />;
      case 'screenshot': return <Camera className="text-pink-400" size={18} />;
      case 'wait': return <Clock className="text-gray-400" size={18} />;
      case 'custom_ai': return <Sparkles className="text-indigo-400" size={18} />;
      default: return <Wand2 className="text-yellow-400" size={18} />;
    }
  };

  const handleCopilotUpdate = (updatedSteps: any[]) => {
    setWorkflow(prev => prev ? { ...prev, blocks: updatedSteps } : prev);
    setGlowing(true);
    setTimeout(() => setGlowing(false), 2000);
  };

  // Node editing handlers
  const updateNodeField = (index: number, field: string, value: any) => {
    if (!workflow) return;
    const newBlocks = [...workflow.blocks];
    newBlocks[index] = { ...newBlocks[index], [field]: value };
    setWorkflow({ ...workflow, blocks: newBlocks });
  };

  const deleteNode = (index: number) => {
    if (!workflow) return;
    const newBlocks = workflow.blocks.filter((_: any, idx: number) => idx !== index);
    setWorkflow({ ...workflow, blocks: newBlocks });
    setSelectedNodeIndex(null);
  };

  const moveNode = (index: number, direction: 'left' | 'right') => {
    if (!workflow) return;
    const newBlocks = [...workflow.blocks];
    const targetIdx = direction === 'left' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= newBlocks.length) return;
    
    // Swap
    const temp = newBlocks[index];
    newBlocks[index] = newBlocks[targetIdx];
    newBlocks[targetIdx] = temp;
    
    setWorkflow({ ...workflow, blocks: newBlocks });
    setSelectedNodeIndex(targetIdx);
  };

  const addNode = (index: number) => {
    if (!workflow) return;
    const newBlocks = [...workflow.blocks];
    const newStep = {
      block_type: 'click',
      description: 'New Click Step',
      target_selector: 'button',
      value: null,
      assertion: null
    };
    newBlocks.splice(index, 0, newStep);
    setWorkflow({ ...workflow, blocks: newBlocks });
    setSelectedNodeIndex(index);
  };

  if (loading) return (
    <div className="flex-grow flex items-center justify-center bg-[#121214] text-[#a1a1aa] h-full">
      <Activity className="animate-spin mr-2" /> Loading workflow builder...
    </div>
  );

  return (
    <div className="flex-grow flex flex-col bg-[#121214] text-[#f4f4f5] h-full overflow-hidden">
      {/* Top Header */}
      <header className="px-6 py-4 border-b border-[#27272a] bg-[#18181b] flex justify-between items-center z-20 shrink-0">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => router.push(`/projects/${id}/planning`)} 
            className="p-2 hover:bg-[#27272a] rounded-lg text-gray-400 transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-lg font-bold flex items-center gap-2 text-white">
              Workflow Graph Visualizer
            </h1>
            <p className="text-gray-400 text-xs mt-0.5">Interactive E2E automated test flow.</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {workflow && (
            <>
              <button 
                onClick={handleSave} disabled={saving}
                className="px-4 py-2 border border-[#27272a] bg-[#1e1e24] hover:bg-[#27272a] text-gray-200 rounded-lg font-medium text-xs flex items-center gap-2 transition-colors disabled:opacity-50"
              >
                {saving ? <Activity size={14} className="animate-spin" /> : <Save size={14} />} 
                Save Draft
              </button>
              <button 
                onClick={handleApprove}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-medium text-xs flex items-center gap-2 transition-colors"
              >
                <CheckCircle size={14} /> 
                Approve & Compile
              </button>
            </>
          )}
          <button 
            onClick={() => setIsCopilotOpen(!isCopilotOpen)}
            className={`p-2 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-semibold ${
              isCopilotOpen ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30' : 'bg-[#1e1e24] text-gray-400 border border-[#27272a] hover:bg-[#27272a]'
            }`}
          >
            {isCopilotOpen ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
            Copilot
          </button>
        </div>
      </header>

      {/* Main Panel Content Split */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left/Middle: Flow Canvas & Specs */}
        <div className="flex-1 flex flex-col overflow-hidden relative">
          {error && <div className="m-4 bg-red-950/40 border border-red-900/50 text-red-300 p-4 rounded-lg text-xs">{error}</div>}

          {testCase && (
            <div className="m-6 bg-[#18181b] border border-[#27272a] p-4 rounded-xl shadow-md shrink-0 flex justify-between items-start gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">Test Case</span>
                  <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ${
                    testCase.priority === 'high' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                    testCase.priority === 'medium' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'bg-gray-500/10 text-gray-400'
                  }`}>{testCase.priority} Priority</span>
                </div>
                <h2 className="text-sm font-bold text-white">{testCase.title}</h2>
                <p className="text-gray-400 text-xs mt-1">{testCase.description}</p>
              </div>
              {workflow && (
                <div className="text-right shrink-0">
                  <span className={`text-[10px] uppercase font-bold px-2 py-1 rounded-full border ${
                    workflow.status === 'approved' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                  }`}>{workflow.status}</span>
                  <div className="text-[10px] text-gray-500 mt-2 font-mono">v{workflow.version || 1}</div>
                </div>
              )}
            </div>
          )}

          {/* Dotted Canvas Area */}
          <div className="flex-1 overflow-hidden relative flex flex-col min-h-0 bg-[#0d0d0f]">
            {!workflow ? (
              <div className="flex-grow flex flex-col items-center justify-center text-center max-w-sm mx-auto select-none p-6">
                <div className="w-14 h-14 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl flex items-center justify-center text-indigo-400 mb-4 shadow-inner shadow-indigo-500/5">
                  <Wand2 size={28} />
                </div>
                <h3 className="text-base font-bold text-white mb-1.5">No Steps Generated</h3>
                <p className="text-gray-400 text-xs mb-6">
                  Generate E2E visual nodes based on requirements and discovery model parameters.
                </p>
                <button 
                  onClick={handleGenerate}
                  disabled={generating}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all w-full justify-center disabled:opacity-50"
                >
                  {generating ? <Activity className="animate-spin" size={14} /> : <Wand2 size={14} />}
                  {generating ? 'Generating Steps...' : 'Auto-Generate Steps'}
                </button>
              </div>
            ) : (
              <div 
                ref={canvasRef}
                id="canvas-container"
                className="flex-grow overflow-auto relative select-none scrollbar-thin flex flex-col justify-start"
                style={{ 
                  backgroundImage: 'radial-gradient(circle, #202024 1px, transparent 1px)', 
                  backgroundSize: '20px 20px' 
                }}
              >
                {/* SVG Connections overlay */}
                <svg className="absolute inset-0 pointer-events-none w-[5000px] h-[2000px] z-0">
                  {connections.map((conn, idx) => (
                    <path
                      key={idx}
                      d={getBezierPath(conn.from, conn.to)}
                      fill="none"
                      stroke={conn.dashed ? '#4f46e5' : '#3f3f46'}
                      strokeWidth={2}
                      strokeDasharray={conn.dashed ? '4,4' : undefined}
                      className={glowing ? 'animate-pulse' : ''}
                    />
                  ))}
                </svg>

                {/* Horizontal row of nodes */}
                <div className="flex items-start gap-20 py-24 px-12 z-10 shrink-0 min-w-max">
                  {/* Start Node */}
                  <div className="flex flex-col items-center">
                    <div className="bg-[#18181b] border border-[#27272a] hover:border-emerald-500/30 rounded-xl px-5 py-4 w-52 shadow-lg flex items-center gap-3 relative transition-all">
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
                        <MousePointerClick size={16} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="text-[9px] uppercase font-bold tracking-wider text-emerald-400">Trigger</span>
                        <h4 className="font-bold text-xs text-white mt-0.5 truncate">Test Trigger</h4>
                        <p className="text-[10px] text-gray-400 mt-0.5 truncate">When clicking 'Test workflow'</p>
                      </div>
                      
                      {/* Port out */}
                      <div 
                        id="port-out-trigger" 
                        className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1.5 w-3 h-3 rounded-full bg-[#18181b] border-2 border-emerald-500 z-10 cursor-pointer"
                        title="Start trigger output"
                      />
                    </div>
                  </div>

                  {/* Flow Action Nodes */}
                  {workflow.blocks.map((block: any, idx: number) => {
                    const isSelected = selectedNodeIndex === idx;
                    const hasWarning = block.description.toLowerCase().includes('download') || block.description.toLowerCase().includes('gemini');

                    return (
                      <div key={idx} className="flex flex-col items-center relative">
                        {/* Node Card */}
                        <div 
                          onClick={() => setSelectedNodeIndex(idx)}
                          className={`bg-[#18181b] border-2 rounded-xl p-4 w-56 shadow-lg relative cursor-pointer transition-all hover:scale-[1.02] ${
                            isSelected 
                              ? 'border-indigo-500 shadow-indigo-500/10' 
                              : 'border-[#27272a] hover:border-[#3f3f46]'
                          } ${glowing ? 'border-indigo-400' : ''}`}
                        >
                          {/* Alert Badge */}
                          {hasWarning && (
                            <div className="absolute -top-1.5 -right-1.5 bg-red-650 text-white rounded-full p-1 border border-[#121214] shadow-md animate-bounce">
                              <AlertTriangle size={10} />
                            </div>
                          )}

                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-[9px] uppercase font-mono bg-[#27272a] px-1.5 py-0.5 rounded text-gray-300">
                              {block.block_type}
                            </span>
                            <span className="text-[10px] font-bold text-gray-500 ml-auto">#{idx + 1}</span>
                          </div>

                          <div className="flex gap-3">
                            <div className="w-8 h-8 rounded-lg bg-[#27272a] flex items-center justify-center shrink-0 border border-[#3f3f46]/30">
                              {getBlockIcon(block.block_type)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="font-bold text-xs text-white truncate" title={block.description}>
                                {block.description}
                              </h4>
                              {block.target_selector && (
                                <p className="text-[10px] font-mono text-gray-400 mt-1 truncate" title={block.target_selector}>
                                  {block.target_selector}
                                </p>
                              )}
                              {block.value && (
                                <p className="text-[9px] text-gray-500 mt-0.5 truncate italic">
                                  val: {block.value}
                                </p>
                              )}
                              {block.assertion && (
                                <p className="text-[9px] text-indigo-400/80 mt-0.5 truncate font-mono">
                                  assert: {block.assertion}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Connection Ports */}
                          <div 
                            id={`port-in-${idx}`}
                            className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1.5 w-3 h-3 rounded-full bg-[#18181b] border-2 border-indigo-500 z-10"
                          />
                          <div 
                            id={`port-out-${idx}`}
                            className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1.5 w-3 h-3 rounded-full bg-[#18181b] border-2 border-indigo-500 z-10"
                          />

                          {/* Extra bottom ports for Model & Parser if Custom AI */}
                          {block.block_type === 'custom_ai' && (
                            <div className="absolute bottom-0 left-0 right-0 flex justify-between px-6 translate-y-1.5 pointer-events-none">
                              <div id={`port-model-${idx}`} className="w-2.5 h-2.5 rounded-full bg-blue-500 border border-[#121214]" title="Model connection" />
                              <div id={`port-parser-${idx}`} className="w-2.5 h-2.5 rounded-full bg-purple-500 border border-[#121214]" title="Parser connection" />
                            </div>
                          )}
                        </div>

                        {/* Custom AI sub-nodes branching directly below */}
                        {block.block_type === 'custom_ai' && (
                          <div className="flex gap-4 mt-12 w-full justify-center shrink-0">
                            <div 
                              id={`node-model-${idx}`} 
                              className="bg-[#16161a] border border-red-500/20 px-3 py-1.5 rounded-full flex items-center gap-2 text-[10px] shadow-lg"
                            >
                              <div className="w-4 h-4 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-400 font-bold font-mono text-[8px]">
                                G
                              </div>
                              <span className="font-semibold text-gray-300">Google Gemini Chat Model</span>
                              <AlertTriangle className="text-red-500 shrink-0" size={10} />
                            </div>
                            <div 
                              id={`node-parser-${idx}`} 
                              className="bg-[#16161a] border border-[#27272a] px-3 py-1.5 rounded-full flex items-center gap-2 text-[10px] shadow-lg text-gray-300"
                            >
                              <div className="w-4 h-4 rounded-full bg-purple-500/10 flex items-center justify-center text-purple-400 font-bold font-mono text-[8px]">
                                &lt;&gt;
                              </div>
                              <span>Structured Output Parser</span>
                            </div>
                          </div>
                        )}
                        
                        {/* Inline plus button helper to quickly insert steps */}
                        <button 
                          onClick={() => addNode(idx + 1)}
                          className="absolute -right-12 top-[18px] bg-[#1e1e24] hover:bg-indigo-600 text-gray-400 hover:text-white border border-[#27272a] hover:border-indigo-500 w-6 h-6 rounded-full flex items-center justify-center transition-all z-20 shadow-md"
                          title="Add step here"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                    );
                  })}

                  {/* End Node */}
                  <div className="flex flex-col items-center">
                    <div className="bg-[#18181b] border border-[#27272a] rounded-xl px-5 py-4 w-44 shadow-lg flex items-center gap-3 relative">
                      <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center border border-indigo-500/20">
                        <CheckCircle size={16} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="text-[9px] uppercase font-bold tracking-wider text-indigo-400">Outcome</span>
                        <h4 className="font-bold text-xs text-white mt-0.5">End Flow</h4>
                      </div>

                      {/* Port in */}
                      <div 
                        id="port-in-end" 
                        className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1.5 w-3 h-3 rounded-full bg-[#18181b] border-2 border-indigo-500 z-10"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Compiled code viewer */}
            {compileResult && (
              <div className="bg-[#18181b] border-t border-[#27272a] z-10 shrink-0">
                <div className="bg-[#1e1e24] px-4 py-2 flex items-center justify-between text-gray-300 text-xs border-b border-[#27272a]">
                  <span className="flex items-center gap-2 font-semibold">
                    <TerminalSquare size={14} className="text-emerald-400" /> Compiled Playwright Spec
                  </span>
                  <button 
                    onClick={() => setCompileResult(null)} 
                    className="text-gray-500 hover:text-gray-300 text-[10px]"
                  >
                    Close
                  </button>
                </div>
                <pre className="p-4 text-emerald-400 font-mono text-xs overflow-x-auto max-h-44 bg-[#0d0d0f]">
                  {compileResult}
                </pre>
              </div>
            )}
          </div>
        </div>

        {/* Floating Sidebar: Selected Node Editor */}
        {selectedNodeIndex !== null && workflow && workflow.blocks[selectedNodeIndex] && (
          <div className="w-80 bg-[#18181b] border-l border-[#27272a] flex flex-col z-20 shadow-2xl overflow-y-auto">
            <div className="p-4 border-b border-[#27272a] flex justify-between items-center bg-[#1e1e24]">
              <h3 className="font-bold text-sm text-white">Edit Node Parameters</h3>
              <button 
                onClick={() => setSelectedNodeIndex(null)}
                className="text-xs text-gray-400 hover:text-white"
              >
                Close
              </button>
            </div>
            
            <div className="p-4 space-y-4 flex-1">
              <div>
                <label className="text-[10px] uppercase font-bold text-gray-400 mb-1 block">Block Type</label>
                <select 
                  value={workflow.blocks[selectedNodeIndex].block_type}
                  onChange={(e) => updateNodeField(selectedNodeIndex, 'block_type', e.target.value)}
                  className="w-full bg-[#27272a] border border-[#3f3f46] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="navigate">Navigate</option>
                  <option value="click">Click</option>
                  <option value="type">Type / Enter Value</option>
                  <option value="verify">Verify / Assert</option>
                  <option value="screenshot">Take Screenshot</option>
                  <option value="wait">Wait / Delay</option>
                  <option value="custom_ai">AI Decision</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-gray-400 mb-1 block">Step Label</label>
                <input 
                  type="text" 
                  value={workflow.blocks[selectedNodeIndex].description || ''} 
                  onChange={(e) => updateNodeField(selectedNodeIndex, 'description', e.target.value)}
                  className="w-full bg-[#27272a] border border-[#3f3f46] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              {workflow.blocks[selectedNodeIndex].target_selector !== null && (
                <div>
                  <label className="text-[10px] uppercase font-bold text-gray-400 mb-1 block">Target Selector</label>
                  <input 
                    type="text" 
                    value={workflow.blocks[selectedNodeIndex].target_selector || ''} 
                    onChange={(e) => updateNodeField(selectedNodeIndex, 'target_selector', e.target.value)}
                    className="w-full bg-[#27272a] border border-[#3f3f46] rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              )}

              {workflow.blocks[selectedNodeIndex].value !== null && (
                <div>
                  <label className="text-[10px] uppercase font-bold text-gray-400 mb-1 block">Input Value</label>
                  <input 
                    type="text" 
                    value={workflow.blocks[selectedNodeIndex].value || ''} 
                    onChange={(e) => updateNodeField(selectedNodeIndex, 'value', e.target.value)}
                    className="w-full bg-[#27272a] border border-[#3f3f46] rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              )}

              {workflow.blocks[selectedNodeIndex].assertion !== null && (
                <div>
                  <label className="text-[10px] uppercase font-bold text-gray-400 mb-1 block">Verify Assertion</label>
                  <input 
                    type="text" 
                    value={workflow.blocks[selectedNodeIndex].assertion || ''} 
                    onChange={(e) => updateNodeField(selectedNodeIndex, 'assertion', e.target.value)}
                    className="w-full bg-[#27272a] border border-[#3f3f46] rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              )}

              {/* Node sorting & insertion tools */}
              <div className="pt-4 border-t border-[#27272a] space-y-2">
                <label className="text-[10px] uppercase font-bold text-gray-400 block mb-1">Actions</label>
                <div className="flex gap-2">
                  <button 
                    disabled={selectedNodeIndex === 0}
                    onClick={() => moveNode(selectedNodeIndex, 'left')}
                    className="flex-1 bg-[#27272a] hover:bg-[#3f3f46] py-1.5 rounded text-xs flex items-center justify-center gap-1 disabled:opacity-30"
                  >
                    <ChevronLeft size={14} /> Move Left
                  </button>
                  <button 
                    disabled={selectedNodeIndex === workflow.blocks.length - 1}
                    onClick={() => moveNode(selectedNodeIndex, 'right')}
                    className="flex-1 bg-[#27272a] hover:bg-[#3f3f46] py-1.5 rounded text-xs flex items-center justify-center gap-1 disabled:opacity-30"
                  >
                    Move Right <ChevronRight size={14} />
                  </button>
                </div>

                <button 
                  onClick={() => deleteNode(selectedNodeIndex)}
                  className="w-full bg-red-950/20 hover:bg-red-650 hover:text-white border border-red-500/20 py-2 rounded-lg text-xs flex items-center justify-center gap-1.5 transition-colors mt-2 text-red-400"
                >
                  <Trash2 size={14} /> Delete Step
                </button>
              </div>
            </div>
          </div>
        )}

        {/* E2E AI Copilot Collapsible Sidebar */}
        {isCopilotOpen && workflow && (
          <div className="w-80 border-l border-border-light flex flex-col z-20 shadow-2xl bg-bg-surface text-text-primary">
            <div className="p-4 border-b border-border-light bg-bg-subtle flex justify-between items-center shrink-0">
              <h3 className="font-bold text-sm text-text-primary flex items-center gap-1.5">
                <Sparkles className="text-accent" size={16} /> AI QA Copilot
              </h3>
              <button 
                onClick={() => setIsCopilotOpen(false)}
                className="text-xs text-text-tertiary hover:text-text-primary cursor-pointer"
              >
                Hide
              </button>
            </div>
            
            <div className="flex-1 min-h-0 bg-bg-surface">
              <CopilotPanel 
                flowId={workflow.id} 
                onFlowUpdate={handleCopilotUpdate}
                onNewFlowCreated={(newWf) => {
                  setWorkflow(newWf);
                  setSelectedNodeIndex(null);
                }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
