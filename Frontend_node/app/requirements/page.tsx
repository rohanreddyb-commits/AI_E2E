'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useRunStore } from '@/lib/store';
import { getDiscoverStatus, generateQAPlan, DiscoverStatusResponse } from '@/lib/api';
import { Bot, Globe, ArrowRight, Loader2, Sparkles, CheckCircle2, Search, Key, ShieldAlert } from 'lucide-react';

export default function RequirementsPage() {
  const router = useRouter();
  const { runId, runUrl, setDiscoveryModel, setQaPlan } = useRunStore();

  const [loading, setLoading] = useState(true);
  const [crawlStatus, setCrawlStatus] = useState<'crawling' | 'ready' | 'failed'>('crawling');
  const [modelData, setModelData] = useState<DiscoverStatusResponse['discoveryModel'] | null>(null);
  const [userPrompt, setUserPrompt] = useState('');
  const [planning, setPlanning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Safe fallback if direct navigation occurs
  useEffect(() => {
    if (!runId) {
      router.push('/');
      return;
    }

    const interval = setInterval(async () => {
      try {
        const res = await getDiscoverStatus(runId);
        if (res.status === 'pending_requirements' && res.discoveryModel) {
          setModelData(res.discoveryModel);
          setDiscoveryModel(res.discoveryModel);
          setCrawlStatus('ready');
          setLoading(false);
          clearInterval(interval);
        } else if (res.status === 'failed') {
          setCrawlStatus('failed');
          setLoading(false);
          clearInterval(interval);
        }
      } catch (err: any) {
        console.error('Error fetching discovery status:', err);
        setError(err.message || 'Error tracking web analysis');
        clearInterval(interval);
      }
    }, 2500);

    return () => clearInterval(interval);
  }, [runId, router, setDiscoveryModel]);

  const handleSuggestClick = (prompt: string) => {
    setUserPrompt(prompt);
  };

  const handleGeneratePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!runId || !userPrompt.trim()) return;

    setPlanning(true);
    setError(null);

    try {
      const plan = await generateQAPlan(runId, userPrompt);
      setQaPlan(plan);
      router.push('/planner');
    } catch (err: any) {
      setError(err.message || 'Failed to generate test plan');
    } finally {
      setPlanning(false);
    }
  };

  return (
    <div className="bg-[#f9f9f8] min-h-screen text-[#111110] font-sans antialiased pb-24">
      {/* Mini header */}
      <header className="h-[52px] bg-white border-b border-[#e8e8e5] flex items-center justify-between px-6 sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 bg-[#4f46e5] rounded flex items-center justify-center text-white">
            <Bot className="w-3.5 h-3.5" />
          </div>
          <span className="font-semibold text-sm">Visual E2E Test Suite</span>
        </div>
        <div className="text-xs text-[#9b9b98] flex items-center gap-2">
          <Globe className="w-3.5 h-3.5 text-[#6b6b69]" />
          <span>Analyzing {runUrl || 'Target Site'}</span>
        </div>
      </header>

      <main className="max-w-[760px] mx-auto px-6 mt-12">
        {crawlStatus === 'crawling' && (
          <div className="bg-white border border-[#e8e8e5] rounded-xl p-8 shadow-xs text-center space-y-6">
            <Loader2 className="w-10 h-10 text-[#4f46e5] animate-spin mx-auto" />
            <div className="space-y-2">
              <h2 className="font-semibold text-lg">AI Crawler Mapping Website Structure</h2>
              <p className="text-sm text-[#6b6b69] max-w-[480px] mx-auto">
                Navigating sitemaps, extracting interactive tags, mapping buttons, inputs, and identifying authentication portals.
              </p>
            </div>

            {/* Simulated progress ticks */}
            <div className="max-w-[320px] mx-auto border-t border-[#e8e8e5] pt-4 text-left space-y-2 text-xs text-[#6b6b69]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-500" />
                <span>Launched browser instance</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-4 h-4 rounded-full border border-dashed border-[#4f46e5] animate-spin shrink-0"></span>
                <span>Crawling main viewport coordinates</span>
              </div>
              <div className="flex items-center gap-2 text-[#9b9b98]">
                <span className="w-4 h-4 rounded-full border border-[#e8e8e5] shrink-0"></span>
                <span>Evaluating Accessibility ARIA tree</span>
              </div>
            </div>
          </div>
        )}

        {crawlStatus === 'failed' && (
          <div className="bg-white border border-[#e8e8e5] rounded-xl p-8 shadow-xs text-center space-y-4">
            <ShieldAlert className="w-10 h-10 text-red-500 mx-auto" />
            <h2 className="font-semibold text-lg text-red-600">Crawler Analysis Failed</h2>
            <p className="text-sm text-[#6b6b69]">
              An error occurred while attempting to parse elements on {runUrl}.
            </p>
            <button
              onClick={() => router.push('/')}
              className="px-4 py-2 bg-[#4f46e5] text-white rounded-lg text-xs hover:bg-[#4338ca] transition-colors"
            >
              Back to start
            </button>
          </div>
        )}

        {crawlStatus === 'ready' && modelData && (
          <div className="space-y-8 animate-fade-in">
            {/* Elements Discovery Summary */}
            <section className="bg-white border border-[#e8e8e5] rounded-xl p-6 shadow-xs space-y-4">
              <div className="flex justify-between items-center border-b border-[#e8e8e5] pb-4">
                <div>
                  <h3 className="font-semibold text-sm text-[#6b6b69] uppercase tracking-wider">Application Model</h3>
                  <h2 className="font-bold text-lg text-[#111110] mt-1">Crawler Discovery Map</h2>
                </div>
                <span className="bg-green-50 text-green-700 text-xs px-2.5 py-1 rounded-full border border-green-200 flex items-center gap-1 font-semibold">
                  <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span> Ready
                </span>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2">
                <div className="bg-[#f9f9f8] p-3 rounded-lg border border-[#e8e8e5] text-center">
                  <span className="text-xl font-bold">{modelData.interactiveElements.buttons.length}</span>
                  <p className="text-xs text-[#6b6b69] mt-0.5">Interactive Buttons</p>
                </div>
                <div className="bg-[#f9f9f8] p-3 rounded-lg border border-[#e8e8e5] text-center">
                  <span className="text-xl font-bold">{modelData.interactiveElements.forms.length}</span>
                  <p className="text-xs text-[#6b6b69] mt-0.5">Form Inputs</p>
                </div>
                <div className="bg-[#f9f9f8] p-3 rounded-lg border border-[#e8e8e5] text-center">
                  <span className="text-xl font-bold">{modelData.interactiveElements.links.length}</span>
                  <p className="text-xs text-[#6b6b69] mt-0.5">Navigation Links</p>
                </div>
                <div className="bg-[#f9f9f8] p-3 rounded-lg border border-[#e8e8e5] text-center">
                  <span className="text-xl font-bold">
                    {modelData.interactiveElements.search.length > 0 ? 'Yes' : 'No'}
                  </span>
                  <p className="text-xs text-[#6b6b69] mt-0.5">Search Input Found</p>
                </div>
              </div>
            </section>

            {/* Input Requirement form */}
            <section className="bg-white border border-[#e8e8e5] rounded-xl p-6 shadow-xs space-y-6">
              <div className="space-y-1">
                <h2 className="font-bold text-lg">Define Test Objective</h2>
                <p className="text-xs text-[#6b6b69]">
                  Describe in plain English what feature flow or scenario path you would like the AI Agent to build.
                </p>
              </div>

              {error && <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-xs">{error}</div>}

              <form onSubmit={handleGeneratePlan} className="space-y-4">
                <div>
                  <textarea
                    rows={4}
                    required
                    value={userPrompt}
                    onChange={(e) => setUserPrompt(e.target.value)}
                    className="w-full bg-[#f9f9f8] border border-[#d4d4d0] rounded-lg p-3 text-sm focus:outline-none focus:border-[#4f46e5] focus:ring-1 focus:ring-[#4f46e5]"
                    placeholder="e.g. Search for MrBeast video, click the thumbnail and check playback begins."
                  />
                </div>

                {/* scrolling chips */}
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-[#6b6b69]">Quick Suggestions:</span>
                  <div className="flex flex-wrap gap-2 text-xs">
                    {[
                      'Search for MrBeast',
                      'Verify homepage forms and buttons',
                      'Search products',
                      'Verify header navigation menus click',
                    ].map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => handleSuggestClick(item)}
                        className="px-3 py-1.5 border border-[#e8e8e5] bg-[#f9f9f8] rounded-full text-[#6b6b69] hover:bg-[#4f46e5]/10 hover:text-[#4f46e5] hover:border-[#4f46e5]/30 transition-colors"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-[#e8e8e5] pt-4 flex justify-end">
                  <button
                    type="submit"
                    disabled={planning || !userPrompt.trim()}
                    className="h-10 px-5 bg-[#4f46e5] text-white rounded-lg text-sm font-semibold hover:bg-[#4338ca] transition-colors flex items-center gap-2 disabled:opacity-50"
                  >
                    {planning ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Planning QA Scenarios...
                      </>
                    ) : (
                      <>
                        Create AI Plan <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
