'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTestRun } from '@/hooks/useTestRun';
import { RunConfig } from '@/lib/types';
import { 
  Bot, Globe, Eye, FileText, CheckSquare, Route, 
  ArrowRight, Key, ShieldCheck, Compass, Play, 
  HelpCircle, ChevronRight, Activity, Award, Check
} from 'lucide-react';

export default function LandingPage() {
  const router = useRouter();
  const { startTestRun, loading, error } = useTestRun();

  // State parameters matching landing configuration form
  const [targetUrl, setTargetUrl] = useState('https://app.yourproduct.com');
  const [authMode, setAuthMode] = useState<'sso' | 'manual' | 'jwt'>('manual');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [jwtToken, setJwtToken] = useState('');
  const [focusInstructions, setFocusInstructions] = useState('');
  const [slowMo, setSlowMo] = useState(500); // balance slowMo speed slider
  const [scope, setScope] = useState<'Smoke' | 'Regression' | 'Performance'>('Smoke');

  const handleLaunchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUrl) return;

    // Map Smoke/Regression/Performance to API run scope
    let apiScope: 'full' | 'targeted' | 'ui_ux' | 'content' | 'flow' = 'full';
    if (scope === 'Smoke') {
      apiScope = 'ui_ux';
    } else if (scope === 'Regression') {
      apiScope = 'full';
    } else if (scope === 'Performance') {
      apiScope = 'flow';
    }

    const runConfig: RunConfig = {
      url: targetUrl,
      auth: {
        mode: authMode,
        credentials: authMode === 'manual' ? { username, password } : undefined,
        jwt: authMode === 'jwt' ? jwtToken : undefined,
      },
      scope: apiScope,
      slowMo
    };

    await startTestRun(runConfig);
  };

  return (
    <div className="bg-bg-page overflow-x-hidden min-h-screen text-on-surface font-sans">
      {/* Section 1: Top Navigation Bar */}
      <header className="fixed top-0 w-full z-50 h-[52px] bg-white border-b border-border-light flex items-center justify-between px-sp-6">
        <div className="flex items-center gap-sp-2">
          <div className="w-6 h-6 bg-primary-container rounded-sm flex items-center justify-center text-white">
            <Bot className="w-4 h-4" />
          </div>
          <span className="font-heading-sm text-[15px] font-semibold text-on-surface">Agentic Tester</span>
        </div>
        <nav className="hidden md:flex items-center gap-sp-6">
          <a className="font-label text-text-secondary hover:text-on-surface transition-colors" href="#">Documentation</a>
          <a className="font-label text-text-secondary hover:text-on-surface transition-colors flex items-center gap-1" href="#">
            GitHub
            <span className="w-3.5 h-3.5"><Globe className="w-3.5 h-3.5 inline" /></span>
          </a>
          <button 
            onClick={() => {
              const el = document.getElementById('launch-config-form');
              el?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="bg-primary-container text-white h-[34px] px-sp-4 rounded-lg font-label text-[13px] hover:opacity-90 transition-opacity flex items-center gap-1 cursor-pointer"
          >
            Launch App
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </nav>
      </header>

      <main className="pt-[52px]">
        {/* Section 2: Hero */}
        <section className="flex flex-col items-center text-center px-sp-6 py-[72px] pb-[64px] relative overflow-hidden">
          {/* Subtle Grid Background */}
          <div 
            className="absolute inset-0 opacity-40 pointer-events-none" 
            style={{
              backgroundImage: 'radial-gradient(var(--border-strong) 0.5px, transparent 0.5px)',
              backgroundSize: '24px 24px'
            }}
          />
          <div className="max-w-[680px] relative z-10">
            <div className="inline-flex items-center bg-accent-light border border-accent-border px-sp-3 py-sp-1 rounded-full mb-sp-6">
              <span className="font-label text-accent-text text-[12px]">AI-Powered QA Automation</span>
            </div>
            <h1 className="font-display text-display text-on-surface mb-sp-4 tracking-tight leading-tight">
              Test any web application. Automatically.
            </h1>
            <p className="font-body-md text-text-secondary max-w-[520px] mx-auto leading-relaxed mb-sp-8">
              Agentic Tester logs into your app, maps every screen, generates hundreds of test cases using AI, executes them in real time, and delivers a detailed report — in minutes, not weeks.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-sp-4">
              <button 
                onClick={() => {
                  const el = document.getElementById('launch-config-form');
                  el?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="w-full sm:w-auto bg-primary-container text-white px-sp-8 h-[44px] rounded-lg font-heading-sm flex items-center justify-center gap-2 hover:opacity-95 transition-all cursor-pointer"
              >
                Start Testing Now
                <ArrowRight className="w-4 h-4" />
              </button>
              <button 
                onClick={() => {
                  const el = document.getElementById('launch-config-form');
                  el?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="w-full sm:w-auto bg-white border border-border-default text-on-surface px-sp-8 h-[44px] rounded-lg font-heading-sm hover:bg-bg-hover transition-all cursor-pointer"
              >
                Watch Demo
              </button>
            </div>
          </div>

          {/* Hero Mockup/Visual */}
          <div className="mt-[64px] w-full max-w-[1000px] border border-border-light bg-white rounded-xl p-sp-1 overflow-hidden">
            <div className="bg-bg-subtle border border-border-light rounded-lg h-[400px] flex items-center justify-center overflow-hidden relative">
              <img 
                className="w-full h-full object-cover" 
                alt="Agentic Tester QA dashboard visual layout showing pass rates and diagnostic logs"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuCUI_vU2uPKKuVF0zhz8zKx_QSHHVZ6Xfuy9IoTHyBRlZm9JT6PqYvjhf7S0ex1fTQi95ZZ7ZijyrG2tLzMwPm8_a4TJ9GzZzan2L5xDkznq1UAbY50py9orMReoiHLxAOFMQDRNS5x1g9ZZOk6VrK76ykpZAHl0b2ERkjNL1Bqi524ZA2HdInBTtxifUjbqPCv-OxJfMtjesNAComkWv0uF55dLAbc366nx0HBqo5j_3xlnWL78PsIctvDuF6wu8y6Yb_eXOulrpBa"
              />
            </div>
          </div>
        </section>

        {/* Section 3: How it Works */}
        <section className="bg-white border-y border-border-light py-[56px]">
          <div className="max-w-[1100px] mx-auto px-sp-6">
            <div className="mb-sp-12">
              <h2 className="font-heading-lg text-on-surface mb-1">How it works</h2>
              <p className="font-body-sm text-text-secondary">Five steps from URL to detailed test report.</p>
            </div>
            <div className="max-w-[900px] mx-auto">
              <div className="relative flex items-center justify-between">
                {/* Connecting Line (Only visible on desktop) */}
                <div className="absolute top-[16px] left-0 w-full h-[1px] bg-border-light z-0" />
                
                {/* Step 1 */}
                <div className="relative z-10 flex flex-col items-center group">
                  <div className="w-8 h-8 rounded-full bg-accent-light border border-accent-border flex items-center justify-center text-accent-text font-bold text-[14px] transition-transform group-hover:scale-110">1</div>
                  <span className="mt-sp-3 font-heading-sm text-[13px] text-on-surface">Analyse</span>
                </div>
                {/* Step 2 */}
                <div className="relative z-10 flex flex-col items-center group">
                  <div className="w-8 h-8 rounded-full bg-accent-light border border-accent-border flex items-center justify-center text-accent-text font-bold text-[14px] transition-transform group-hover:scale-110">2</div>
                  <span className="mt-sp-3 font-heading-sm text-[13px] text-on-surface">Discover</span>
                </div>
                {/* Step 3 */}
                <div className="relative z-10 flex flex-col items-center group">
                  <div className="w-8 h-8 rounded-full bg-accent-light border border-accent-border flex items-center justify-center text-accent-text font-bold text-[14px] transition-transform group-hover:scale-110">3</div>
                  <span className="mt-sp-3 font-heading-sm text-[13px] text-on-surface">Generate</span>
                </div>
                {/* Step 4 */}
                <div className="relative z-10 flex flex-col items-center group">
                  <div className="w-8 h-8 rounded-full bg-accent-light border border-accent-border flex items-center justify-center text-accent-text font-bold text-[14px] transition-transform group-hover:scale-110">4</div>
                  <span className="mt-sp-3 font-heading-sm text-[13px] text-on-surface">Execute</span>
                </div>
                {/* Step 5 */}
                <div className="relative z-10 flex flex-col items-center group">
                  <div className="w-8 h-8 rounded-full bg-accent-light border border-accent-border flex items-center justify-center text-accent-text font-bold text-[14px] transition-transform group-hover:scale-110">5</div>
                  <span className="mt-sp-3 font-heading-sm text-[13px] text-on-surface">Report</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Key Capabilities */}
        <section className="bg-bg-page py-[56px]">
          <div className="max-w-[1100px] mx-auto px-sp-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-sp-6">
              {/* Card 1 */}
              <div className="bg-white border border-border-light rounded-xl p-sp-6 border-l-[3px] border-l-primary-container">
                <div className="w-10 h-10 rounded-lg bg-bg-subtle flex items-center justify-center mb-sp-4 text-primary-container">
                  <Eye className="w-5 h-5" />
                </div>
                <h3 className="font-heading-md text-on-surface mb-sp-2">UI/UX Audit</h3>
                <p className="font-body-sm text-text-secondary">Detect accessibility issues, visual regressions, and broken components across different viewport sizes automatically.</p>
              </div>
              {/* Card 2 */}
              <div className="bg-white border border-border-light rounded-xl p-sp-6 border-l-[3px] border-l-info">
                <div className="w-10 h-10 rounded-lg bg-info-bg flex items-center justify-center mb-sp-4 text-info">
                  <FileText className="w-5 h-5" />
                </div>
                <h3 className="font-heading-md text-on-surface mb-sp-2">Content Audit</h3>
                <p className="font-body-sm text-text-secondary">Scan for 404s, broken links, SEO metadata gaps, and spelling errors across your entire application Sitemap.</p>
              </div>
              {/* Card 3 */}
              <div className="bg-white border border-border-light rounded-xl p-sp-6 border-l-[3px] border-l-pass">
                <div className="w-10 h-10 rounded-lg bg-pass-bg flex items-center justify-center mb-sp-4 text-pass">
                  <CheckSquare className="w-5 h-5" />
                </div>
                <h3 className="font-heading-md text-on-surface mb-sp-2">Functional Tests</h3>
                <p className="font-body-sm text-text-secondary">AI agents verify business logic, form validation, and data integrity by interacting with your application like a human.</p>
              </div>
              {/* Card 4 */}
              <div className="bg-white border border-border-light rounded-xl p-sp-6 border-l-[3px] border-l-warn">
                <div className="w-10 h-10 rounded-lg bg-warn-bg flex items-center justify-center mb-sp-4 text-warn">
                  <Route className="w-5 h-5" />
                </div>
                <h3 className="font-heading-md text-on-surface mb-sp-2">Flow Tests</h3>
                <p className="font-body-sm text-text-secondary">End-to-end critical path monitoring (Checkout, Onboarding, Sign-up) ensures your main funnels are always operational.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 5: Launch Configuration Form */}
        <section id="launch-config-form" className="bg-white border-t border-border-light py-[56px] pb-[72px]">
          <div className="max-w-[1100px] mx-auto px-sp-6 flex flex-col items-center">
            <div className="text-center mb-[40px]">
              <h2 className="font-display text-[24px] text-on-surface mb-sp-2">Ready to launch?</h2>
              <p className="font-body-md text-text-secondary">Configure your first test run in seconds.</p>
            </div>
            
            <div className="w-full max-w-[640px] bg-white border border-border-light rounded-xl p-[28px] md:p-[32px]">
              <form onSubmit={handleLaunchSubmit} className="space-y-sp-6">
                {error && (
                  <div className="p-sp-3 bg-fail-bg border border-fail-border text-fail rounded-lg font-body-sm mb-4">
                    {error}
                  </div>
                )}

                {/* URL Field */}
                <div>
                  <label className="block font-label text-on-surface mb-sp-2">
                    Application URL
                  </label>
                  <div className="relative">
                    <span className="absolute left-sp-3 top-1/2 -translate-y-1/2 text-text-tertiary">
                      <Globe className="w-[18px] h-[18px]" />
                    </span>
                    <input 
                      type="url"
                      required
                      value={targetUrl}
                      onChange={(e) => setTargetUrl(e.target.value)}
                      className="w-full h-[38px] pl-[48px] border border-border-default rounded-lg font-body-sm focus:ring-2 focus:ring-primary-container/10 focus:border-primary-container outline-none transition-all"
                      placeholder="https://app.yourproduct.com"
                    />
                  </div>
                </div>

                {/* Authentication selector */}
                <div>
                  <label className="block font-label text-on-surface mb-sp-2">
                    Authentication
                  </label>
                  <div className="flex gap-sp-2">
                    <button 
                      type="button"
                      onClick={() => setAuthMode('manual')}
                      className={`flex-1 h-[34px] rounded-lg font-label text-[12px] flex items-center justify-center cursor-pointer transition-colors ${
                        authMode === 'manual' 
                          ? 'bg-primary-container text-white font-medium' 
                          : 'bg-white border border-border-default text-text-secondary hover:bg-bg-hover'
                      }`}
                    >
                      Manual Login
                    </button>
                    <button 
                      type="button"
                      onClick={() => setAuthMode('jwt')}
                      className={`flex-1 h-[34px] rounded-lg font-label text-[12px] flex items-center justify-center cursor-pointer transition-colors ${
                        authMode === 'jwt' 
                          ? 'bg-primary-container text-white font-medium' 
                          : 'bg-white border border-border-default text-text-secondary hover:bg-bg-hover'
                      }`}
                    >
                      JWT Token
                    </button>
                    <button 
                      type="button"
                      onClick={() => setAuthMode('sso')}
                      className={`flex-1 h-[34px] rounded-lg font-label text-[12px] flex items-center justify-center cursor-pointer transition-colors ${
                        authMode === 'sso' 
                          ? 'bg-primary-container text-white font-medium' 
                          : 'bg-white border border-border-default text-text-secondary hover:bg-bg-hover'
                      }`}
                    >
                      SSO / OAuth
                    </button>
                  </div>

                  {/* Auth Forms */}
                  {authMode === 'manual' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4 animate-fadeIn">
                      <input 
                        type="text"
                        placeholder="Username / Email"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="h-[38px] border border-border-default rounded-lg px-sp-3 font-body-sm focus:ring-2 focus:ring-primary-container/10 focus:border-primary-container outline-none"
                      />
                      <input 
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="h-[38px] border border-border-default rounded-lg px-sp-3 font-body-sm focus:ring-2 focus:ring-primary-container/10 focus:border-primary-container outline-none"
                      />
                    </div>
                  )}

                  {authMode === 'jwt' && (
                    <div className="mt-4 animate-fadeIn">
                      <input 
                        type="text"
                        placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                        value={jwtToken}
                        onChange={(e) => setJwtToken(e.target.value)}
                        className="w-full h-[38px] border border-border-default rounded-lg px-sp-3 font-mono text-xs focus:ring-2 focus:ring-primary-container/10 focus:border-primary-container outline-none"
                      />
                    </div>
                  )}

                  {authMode === 'sso' && (
                    <div className="mt-4 p-4 border border-dashed border-border-default rounded-lg text-center font-body-sm text-text-secondary">
                      Upload configuration states via JWT/Manual methods for offline stubs.
                    </div>
                  )}
                </div>

                {/* Focus Instructions */}
                <div>
                  <label className="block font-label text-on-surface mb-sp-2">
                    Focus Instructions
                  </label>
                  <textarea 
                    value={focusInstructions}
                    onChange={(e) => setFocusInstructions(e.target.value)}
                    className="w-full min-h-[80px] p-sp-3 border border-border-default rounded-lg font-body-sm focus:ring-2 focus:ring-primary-container/10 focus:border-primary-container outline-none resize-none"
                    placeholder="e.g. Focus primarily on the checkout flow and user profile settings..."
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-sp-6">
                  {/* Execution Speed */}
                  <div>
                    <label className="block font-label text-on-surface mb-sp-2">
                      Execution Speed
                    </label>
                    <input 
                      type="range"
                      min="0"
                      max="2000"
                      step="100"
                      value={slowMo}
                      onChange={(e) => setSlowMo(Number(e.target.value))}
                      className="w-full h-1.5 bg-border-light rounded-lg appearance-none cursor-pointer accent-primary-container"
                    />
                    <div className="flex justify-between mt-sp-1">
                      <span className="font-caption text-text-tertiary">Safe</span>
                      <span className="font-caption text-text-tertiary">Balanced</span>
                      <span className="font-caption text-text-tertiary">Turbo</span>
                    </div>
                  </div>

                  {/* Test Scope */}
                  <div>
                    <label className="block font-label text-on-surface mb-sp-2">
                      Test Scope
                    </label>
                    <div className="flex flex-wrap gap-sp-2">
                      {(['Smoke', 'Regression', 'Performance'] as const).map((sc) => (
                        <button
                          key={sc}
                          type="button"
                          onClick={() => setScope(sc)}
                          className={`px-sp-2 py-sp-1 border font-caption rounded flex items-center gap-1 cursor-pointer transition-all ${
                            scope === sc 
                              ? 'bg-bg-subtle border-border-light text-on-surface font-medium' 
                              : 'bg-white border border-border-light text-text-secondary hover:border-primary-container'
                          }`}
                        >
                          <span>{sc}</span>
                          {scope === sc && <Check className="w-3 h-3 text-on-surface" />}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <button 
                  type="submit" 
                  disabled={loading}
                  className="w-full h-[40px] bg-primary-container text-white rounded-lg font-heading-sm flex items-center justify-center gap-2 hover:opacity-90 active:scale-95 transition-all mt-sp-4 cursor-pointer disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Activity className="w-4 h-4 animate-spin" />
                      Analyzing & Generating Tests...
                    </>
                  ) : (
                    <>
                      <span>Analyse & Generate Tests</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full py-sp-12 px-sp-6 border-t border-border-light bg-white">
        <div className="max-w-[1100px] mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-sp-8">
          <div className="flex flex-col gap-sp-2">
            <div className="flex items-center gap-sp-2">
              <div className="w-5 h-5 bg-on-surface rounded-sm flex items-center justify-center text-white">
                <Bot className="w-3.5 h-3.5" />
              </div>
              <span className="font-heading-sm font-semibold tracking-tight text-on-surface">Agentic Tester</span>
            </div>
            <p className="font-caption text-text-tertiary">© 2026 Agentic Tester AI. All rights reserved.</p>
          </div>
          <div className="flex flex-wrap gap-x-sp-8 gap-y-sp-4">
            <a className="font-caption text-text-secondary hover:text-primary transition-colors text-xs" href="#">Privacy Policy</a>
            <a className="font-caption text-text-secondary hover:text-primary transition-colors text-xs" href="#">Terms of Service</a>
            <a className="font-caption text-text-secondary hover:text-primary transition-colors text-xs" href="#">Contact Support</a>
            <a className="font-caption text-text-secondary hover:text-primary transition-colors text-xs" href="#">Twitter</a>
            <a className="font-caption text-text-secondary hover:text-primary transition-colors text-xs" href="#">LinkedIn</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
