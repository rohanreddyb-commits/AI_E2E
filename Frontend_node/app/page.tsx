'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  Bot, ArrowRight, Activity, ShieldAlert, PlayCircle, 
  Terminal, Search, FileText, BrainCircuit, ListTodo, 
  BarChart3, Sparkles, Code2, Cpu
} from 'lucide-react';

export default function LandingPage() {
  const [activeStep, setActiveStep] = useState(0);

  const steps = [
    {
      title: "1. Web App Discovery",
      desc: "Automatically crawl your application under test, parsing routes, links, inputs, and interactive DOM nodes to build a comprehensive application map.",
      icon: Search,
      badge: "Discovery",
      preview: (
        <div className="bg-[#121214] border border-[#27272a] rounded-xl p-4 font-mono text-[11px] text-gray-400 space-y-2">
          <div className="text-emerald-400 font-bold">// Crawling http://my-app.com...</div>
          <div>{"→"} Discovered: <span className="text-white">/login</span></div>
          <div>{"→"} Discovered: <span className="text-white">/dashboard</span></div>
          <div>{"→"} Discovered: <span className="text-white">/profile</span></div>
          <div className="text-gray-500">Scraped 34 interactive elements (buttons, inputs)</div>
        </div>
      )
    },
    {
      title: "2. Requirements Alignment",
      desc: "Import or define software requirement specifications. The platform automatically indexes your feature specs to build target coverage maps.",
      icon: FileText,
      badge: "Requirements",
      preview: (
        <div className="bg-[#121214] border border-[#27272a] rounded-xl p-4 space-y-3">
          <div className="flex justify-between items-center text-xs">
            <span className="text-white font-semibold">REQ-012: User Search Input</span>
            <span className="bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded text-[10px] font-bold">HIGH</span>
          </div>
          <p className="text-[11px] text-gray-400">{"\"The dashboard must contain a search input. Pressing Enter must filter results immediately without page reload.\""}</p>
        </div>
      )
    },
    {
      title: "3. Visual Step Compilation",
      desc: "Define action sequences (clicks, text input, asserts) visually. The system compiles these block definitions into executable Playwright spec code on the fly.",
      icon: ListTodo,
      badge: "Planning & Compilation",
      preview: (
        <div className="bg-[#121214] border border-[#27272a] rounded-xl p-4 font-mono text-[11px] space-y-1 text-indigo-300">
          <div><span className="text-pink-400">test</span>(<span className="text-emerald-300">{"'Search Flow'"}</span>, <span className="text-amber-300">async</span> ({"{ page }"}) =&gt; {"{"}</div>
          <div className="pl-4">await page.goto(<span className="text-emerald-300">{"'/dashboard'"}</span>);</div>
          <div className="pl-4">await <span className="text-white">executeActionWithHealing</span>(page, {"{"});</div>
          <div className="pl-8">actionType: <span className="text-emerald-300">{"'type'"}</span>,</div>
          <div className="pl-8">originalSelector: <span className="text-emerald-300">{"'#search-input'"}</span></div>
          <div className="pl-4">{"});"}</div>
          <div>{"});"}</div>
        </div>
      )
    },
    {
      title: "4. Self-Healing Execution",
      desc: "Execute your test suite. If an element locator fails due to UI changes, our dual-tier engine invokes local similarity metrics and NVIDIA live LLM fallback to heal the step and resume execution.",
      icon: PlayCircle,
      badge: "Automated Runner",
      preview: (
        <div className="bg-[#121214] border border-[#27272a] rounded-xl p-4 space-y-2 text-xs">
          <div className="text-red-400 font-bold flex items-center gap-1.5">
            <ShieldAlert size={14} /> Element '#target-btn' not visible (Timeout 5s)
          </div>
          <div className="text-gray-400 text-[11px]">Dismissing overlays (Escape key)...</div>
          <div className="text-indigo-400 font-semibold">{"→ Heuristics matched: \"getByRole('button', { name: 'Click Me' })\""}</div>
          <div className="text-emerald-400 font-bold">{"→ Verification success! Resuming execution..."}</div>
        </div>
      )
    },
    {
      title: "5. Standalone Diagnostic Reports",
      desc: "Parse aggregate stats, copy recordings, and construct developer-friendly standalone HTML reports containing embedded logs, failure screenshots, and self-healing analysis.",
      icon: BarChart3,
      badge: "Reporting & Insights",
      preview: (
        <div className="bg-[#121214] border border-[#27272a] rounded-xl p-4 flex items-center justify-between text-xs">
          <div>
            <span className="text-white font-semibold">execution-report-pXsul4.html</span>
            <div className="text-[10px] text-gray-500 mt-1">Single-file. Embedded logs & screenshots.</div>
          </div>
          <button className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-3 py-1.5 rounded-lg text-[10px]">
            Download Report
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="min-h-screen bg-[#09090b] text-[#e4e4e7] overflow-y-auto selection:bg-indigo-500/30">
      
      {/* Background glowing canvas */}
      <div className="absolute top-0 left-0 w-full h-[600px] overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-[100px] left-[15%] w-[450px] h-[450px] bg-indigo-600/10 rounded-full blur-[120px] animate-pulse"></div>
        <div className="absolute top-[100px] right-[20%] w-[350px] h-[350px] bg-purple-600/10 rounded-full blur-[100px]"></div>
      </div>

      {/* Header Sticky Navigation */}
      <header className="sticky top-0 w-full z-40 bg-[#09090b]/80 backdrop-blur-md border-b border-[#1f1f23] px-10 py-3.5 flex justify-between items-center">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 bg-indigo-600 rounded flex items-center justify-center text-white shadow-lg shadow-indigo-600/20">
            <Bot size={16} />
          </div>
          <span className="font-bold text-sm text-white tracking-tight">Agentic Tester</span>
        </div>
        
        <div className="flex items-center gap-6">
          <Link href="/dashboard" className="text-xs font-semibold text-gray-300 hover:text-white transition-colors">
            Workspace
          </Link>
          <Link href="/dashboard" className="px-4 py-1.5 bg-[#18181b] border border-[#27272a] hover:bg-[#202024] text-white text-xs font-semibold rounded-lg shadow-sm transition-all cursor-pointer">
            Go to Dashboard
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative z-10 max-w-4xl mx-auto text-center px-6 pt-24 pb-16">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[10px] font-bold uppercase tracking-wider mb-6 animate-fade-in">
          <Sparkles size={10} /> Next-Generation QA Automation
        </div>
        
        <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight leading-tight mb-6">
          Agentic E2E Testing with <br/>
          <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
            Self-Healing Live Automation
          </span>
        </h1>
        
        <p className="text-sm md:text-base text-gray-400 max-w-2xl mx-auto leading-relaxed mb-10">
          Sync software requirements, map application routers automatically, compile test specifications visually, and execute E2E tests with double-tier self-healing logic powered by heuristics and live AI.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/dashboard" className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition-all cursor-pointer">
            Launch Platform Workspace <ArrowRight size={14} />
          </Link>
          <a href="#workflow" className="px-6 py-3 bg-[#18181b] border border-[#27272a] hover:bg-[#202024] text-gray-300 hover:text-white rounded-xl text-xs font-bold transition-all">
            See How it Works
          </a>
        </div>
      </section>

      {/* Stepper Workflow Visualizer */}
      <section id="workflow" className="relative z-10 max-w-5xl mx-auto px-6 py-20 border-t border-[#1a1a1e]">
        <div className="text-center mb-16">
          <h2 className="text-2xl font-extrabold text-white tracking-tight">Interactive E2E Testing Workflow</h2>
          <p className="text-xs text-gray-400 mt-2">Click each phase to inspect the actions and data models generated at runtime.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          {/* Stepper controls */}
          <div className="md:col-span-5 space-y-3">
            {steps.map((s, idx) => (
              <button
                key={idx}
                onClick={() => setActiveStep(idx)}
                className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer ${
                  activeStep === idx 
                    ? 'bg-[#18181b] border-indigo-500/50 shadow-md shadow-indigo-500/5' 
                    : 'bg-transparent border-transparent hover:bg-[#141416]/50 text-gray-400 hover:text-gray-200'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-lg ${
                    activeStep === idx ? 'bg-indigo-600 text-white' : 'bg-[#1e1e24] text-gray-400'
                  }`}>
                    <s.icon size={16} />
                  </div>
                  <div>
                    <h3 className={`text-xs font-bold ${activeStep === idx ? 'text-white' : 'text-gray-400'}`}>
                      {s.title}
                    </h3>
                    <span className="text-[9px] uppercase tracking-wider text-gray-500 font-semibold">
                      {s.badge}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Stepper preview visualization */}
          <div className="md:col-span-7 bg-[#141416] border border-[#27272a] rounded-2xl p-6 shadow-xl relative min-h-[300px] flex flex-col justify-between">
            <div className="flex justify-between items-center border-b border-[#27272a]/60 pb-3 mb-4">
              <span className="text-[10px] uppercase tracking-widest text-indigo-400 font-bold">Runtime Context Preview</span>
              <div className="flex gap-1.5">
                <span className="w-2 h-2 rounded-full bg-red-500/60"></span>
                <span className="w-2 h-2 rounded-full bg-amber-500/60"></span>
                <span className="w-2 h-2 rounded-full bg-emerald-500/60"></span>
              </div>
            </div>

            <div className="flex-1 flex flex-col justify-center">
              <h4 className="text-sm font-bold text-white mb-2">{steps[activeStep].title}</h4>
              <p className="text-xs text-gray-400 leading-relaxed mb-6">
                {steps[activeStep].desc}
              </p>
              {steps[activeStep].preview}
            </div>
          </div>
        </div>
      </section>

      {/* Bento Bento Grid Feature Section */}
      <section className="relative z-10 max-w-5xl mx-auto px-6 py-20 border-t border-[#1a1a1e]">
        <div className="text-center mb-16">
          <h2 className="text-2xl font-extrabold text-white tracking-tight">Core Automation Features</h2>
          <p className="text-xs text-gray-400 mt-2">Engineered for resilience, speed, and comprehensive QA diagnostics.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1: AI Heuristic Self-Healing */}
          <div className="bg-[#18181b] border border-[#27272a] p-6 rounded-2xl hover:border-indigo-500/50 hover:shadow-lg hover:shadow-indigo-500/5 transition-all">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mb-5">
              <Cpu size={20} />
            </div>
            <h3 className="text-sm font-bold text-white mb-2">Dual-Tier Self-Healing</h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Recovers from broken selectors dynamically. Falls back from local tag-level heuristics to a live query using LLM completions.
            </p>
          </div>

          {/* Card 2: Real-time CDP Screencast */}
          <div className="bg-[#18181b] border border-[#27272a] p-6 rounded-2xl hover:border-emerald-500/50 hover:shadow-lg hover:shadow-emerald-500/5 transition-all">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mb-5">
              <Activity size={20} />
            </div>
            <h3 className="text-sm font-bold text-white mb-2">Live CDP Browser Viewport</h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Monitor browser execution in real-time. Frames are streamed via WebSockets directly into your dashboard, alongside log feeds.
            </p>
          </div>

          {/* Card 3: Downloadable HTML Reports */}
          <div className="bg-[#18181b] border border-[#27272a] p-6 rounded-2xl hover:border-pink-500/50 hover:shadow-lg hover:shadow-pink-500/5 transition-all">
            <div className="w-10 h-10 rounded-xl bg-pink-500/10 border border-pink-500/20 text-pink-400 flex items-center justify-center mb-5">
              <Code2 size={20} />
            </div>
            <h3 className="text-sm font-bold text-white mb-2">Portable HTML Reports</h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Generate self-contained execution reports containing step flows, Base64 embedded screenshots, and stdout logs.
            </p>
          </div>
        </div>
      </section>

      {/* CTA Footer Section */}
      <section className="relative z-10 bg-gradient-to-b from-transparent to-indigo-950/20 border-t border-[#1a1a1e] py-20 px-6 text-center">
        <h2 className="text-3xl font-extrabold text-white tracking-tight mb-4">Ready to automate your E2E workflows?</h2>
        <p className="text-xs text-gray-400 max-w-lg mx-auto mb-8 leading-relaxed">
          Skip manual script writing. Let AI trace your applications, align your specifications, and heal code selectors dynamically.
        </p>
        <Link href="/dashboard" className="px-8 py-3 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-indigo-600/20 transition-all cursor-pointer">
          Open Workspace Dashboard
        </Link>
        <p className="text-[10px] text-gray-500 mt-12">&copy; {new Date().getFullYear()} Agentic Tester. Powered by Playwright and AI Heuristics.</p>
      </section>

    </div>
  );
}
