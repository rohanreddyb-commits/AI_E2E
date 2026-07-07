'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useRunStore } from '@/lib/store';
import { 
  Terminal, LayoutDashboard, PlayCircle, Settings, LogOut, 
  HelpCircle, ChevronRight, Award, Shield, Activity
} from 'lucide-react';

interface SidebarProps {
  runId?: string;
  variant?: 'landing' | 'planner' | 'execution' | 'report' | 'audit';
}

export function Sidebar({ runId, variant }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const activeRunId = useRunStore((state) => state.runId) || runId;
  const status = useRunStore((state) => state.status);
  const scenarios = useRunStore((state) => state.scenarios);

  const handleLogout = (e: React.MouseEvent) => {
    e.preventDefault();
    router.push('/');
  };

  const isTabActive = (path: string, itemVariant?: string) => {
    if (itemVariant && variant === itemVariant) return true;
    return pathname === path;
  };

  return (
    <aside className="w-[220px] bg-bg-surface border-r border-border-light flex flex-col h-screen fixed left-0 top-0 z-40 font-sans text-on-surface">
      {/* Logo */}
      <div className="h-[52px] flex items-center px-sp-4 border-b border-border-light gap-sp-2">
        <div className="w-6 h-6 bg-primary-container rounded flex items-center justify-center text-white">
          <Terminal className="w-3.5 h-3.5" />
        </div>
        <span className="font-heading-sm font-semibold tracking-tight">Agentic Tester</span>
      </div>

      <div className="flex-1 overflow-y-auto p-sp-4 space-y-sp-6 flex flex-col">
        {/* Dynamic Context Card */}
        {activeRunId && (variant === 'execution' || variant === 'report' || variant === 'audit') && (
          <div className="bg-bg-subtle p-sp-3 rounded-[6px] border border-border-light">
            <div className="font-label text-[11px] font-bold text-on-surface truncate">
              {scenarios[0]?.description || 'app.myproduct.com'}
            </div>
            <div className="font-caption text-text-tertiary mt-1 flex items-center gap-1.5 truncate">
              <span>Full sweep</span>
              <span className="w-1.5 h-1.5 bg-text-tertiary rounded-full"></span>
              <span>2m 41s</span>
            </div>
          </div>
        )}

        {/* Navigation Section */}
        <div className="space-y-sp-4 flex-1">
          <nav className="space-y-1">
            <div className="font-caption text-text-tertiary uppercase tracking-wider px-sp-2 mb-sp-2 text-[10px]">
              Screens
            </div>
            
            <Link 
              href="/"
              className={`flex items-center gap-sp-3 px-sp-2 py-1.5 font-body-sm rounded-lg transition-colors ${
                isTabActive('/', 'landing') 
                  ? 'bg-accent-light text-accent-text font-semibold' 
                  : 'text-text-secondary hover:bg-bg-hover hover:text-on-surface'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard</span>
            </Link>

            <Link 
              href="/planner"
              className={`flex items-center justify-between gap-sp-2 px-sp-2 py-1.5 font-body-sm rounded-lg transition-colors ${
                isTabActive('/planner', 'planner') 
                  ? 'bg-accent-light text-accent-text font-semibold' 
                  : 'text-text-secondary hover:bg-bg-hover hover:text-on-surface'
              }`}
            >
              <div className="flex items-center gap-sp-3">
                <Shield className="w-4 h-4" />
                <span>Test Planner</span>
              </div>
              {scenarios.length > 0 && (
                <span className="bg-bg-subtle border border-border-light text-text-secondary text-[10px] px-1.5 py-0.5 rounded-full font-semibold">
                  {scenarios.length}
                </span>
              )}
            </Link>

            {activeRunId && (
              <>
                <Link 
                  href={`/run/${activeRunId}`}
                  className={`flex items-center gap-sp-3 px-sp-2 py-1.5 font-body-sm rounded-lg transition-colors ${
                    isTabActive(`/run/${activeRunId}`, 'execution') 
                      ? 'bg-accent-light text-accent-text font-semibold' 
                      : 'text-text-secondary hover:bg-bg-hover hover:text-on-surface'
                  }`}
                >
                  <PlayCircle className="w-4 h-4" />
                  <span>Live Execution</span>
                </Link>

                <Link 
                  href={`/run/${activeRunId}/report`}
                  className={`flex items-center gap-sp-3 px-sp-2 py-1.5 font-body-sm rounded-lg transition-colors ${
                    isTabActive(`/run/${activeRunId}/report`, 'report') 
                      ? 'bg-accent-light text-accent-text font-semibold' 
                      : 'text-text-secondary hover:bg-bg-hover hover:text-on-surface'
                  }`}
                >
                  <Award className="w-4 h-4" />
                  <span>Detailed Report</span>
                </Link>

                <Link 
                  href={`/run/${activeRunId}/ui-ux-audit`}
                  className={`flex items-center gap-sp-3 px-sp-2 py-1.5 font-body-sm rounded-lg transition-colors ${
                    isTabActive(`/run/${activeRunId}/ui-ux-audit`, 'audit') 
                      ? 'bg-accent-light text-accent-text font-semibold' 
                      : 'text-text-secondary hover:bg-bg-hover hover:text-on-surface'
                  }`}
                >
                  <Activity className="w-4 h-4" />
                  <span>UI/UX Audit</span>
                </Link>
              </>
            )}
          </nav>

          {/* Test Results Progress Sub-nav */}
          {variant === 'report' && (
            <div className="pt-sp-4 border-t border-border-light">
              <button className="flex items-center justify-between w-full px-sp-2 py-sp-1 text-text-tertiary font-label text-[10px] uppercase tracking-wider mb-sp-2">
                <span>Test Results</span>
                <ChevronRight className="w-3 h-3 rotate-90" />
              </button>
              <div className="space-y-sp-3 px-sp-2 text-xs">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between font-body-sm text-text-secondary">
                    <span>UI/UX Audit</span>
                    <span className="text-fail font-semibold">4 fail</span>
                  </div>
                  <div className="h-1 w-full bg-bg-subtle rounded-full overflow-hidden">
                    <div className="h-full bg-pass" style={{ width: '66%' }}></div>
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between font-body-sm text-text-secondary">
                    <span>Content Audit</span>
                    <span className="text-warn font-semibold">2 warn</span>
                  </div>
                  <div className="h-1 w-full bg-bg-subtle rounded-full overflow-hidden">
                    <div className="h-full bg-pass" style={{ width: '75%' }}></div>
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between font-body-sm text-text-secondary">
                    <span>Functional</span>
                    <span className="text-pass font-semibold">12 pass</span>
                  </div>
                  <div className="h-1 w-full bg-bg-subtle rounded-full overflow-hidden">
                    <div className="h-full bg-pass" style={{ width: '92%' }}></div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Settings and Support group */}
          <nav className="space-y-1 pt-sp-4 border-t border-border-light">
            <div className="font-caption text-text-tertiary uppercase tracking-wider px-sp-2 mb-sp-2 text-[10px]">
              Support
            </div>
            
            <a 
              href="#"
              className="flex items-center gap-sp-3 px-sp-2 py-1.5 font-body-sm rounded-lg text-text-secondary hover:bg-bg-hover hover:text-on-surface transition-colors"
            >
              <Settings className="w-4 h-4" />
              <span>Settings</span>
            </a>

            <a 
              href="#"
              className="flex items-center gap-sp-3 px-sp-2 py-1.5 font-body-sm rounded-lg text-text-secondary hover:bg-bg-hover hover:text-on-surface transition-colors"
            >
              <HelpCircle className="w-4 h-4" />
              <span>Help & Docs</span>
            </a>
          </nav>
        </div>

        {/* Footer Profile Status Block */}
        <div className="mt-auto border-t border-border-light pt-sp-4">
          {activeRunId && status === 'running' ? (
            <div className="flex items-center gap-2 p-1">
              <span className="w-2 h-2 bg-running rounded-full animate-pulse"></span>
              <span className="font-caption font-medium text-on-surface text-[12px] truncate">
                Executing tests...
              </span>
            </div>
          ) : activeRunId && status === 'completed' ? (
            <div className="flex items-center justify-between p-1">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-pass rounded-full"></span>
                <span className="font-caption text-on-surface font-medium text-[12px]">Run complete</span>
              </div>
              <span className="font-caption text-text-tertiary text-[11px]">57 tests</span>
            </div>
          ) : (
            <div className="flex items-center justify-between p-1">
              <span className="font-caption text-text-tertiary text-[11px]">QA Workspace</span>
              <span className="text-[10px] bg-bg-subtle border border-border-light text-text-secondary px-1.5 py-0.5 rounded font-semibold">
                Free Tier
              </span>
            </div>
          )}
          
          <button 
            onClick={handleLogout}
            className="flex items-center gap-sp-3 w-full px-sp-2 py-1.5 font-body-sm text-text-secondary hover:text-fail rounded-lg hover:bg-fail-bg/20 transition-colors mt-2 text-left"
          >
            <LogOut className="w-4 h-4" />
            <span>Log Out</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
