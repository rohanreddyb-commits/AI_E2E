'use client';

import React, { useEffect } from 'react';
import { useParams, useRouter, usePathname } from 'next/navigation';
import { useProjectStore } from '@/lib/store';
import { getProject } from '@/lib/api';
import {
  Bot, LayoutDashboard, Search, FileText,
  BrainCircuit, ListTodo, PlayCircle, BarChart3, Settings, ShieldAlert, Crosshair, Network
} from 'lucide-react';

export default function ProjectLayout({ children }: { children: React.ReactNode }) {
  const { id } = useParams();
  const router = useRouter();
  const pathname = usePathname();
  const { setProjectId, setProjectName, projectName } = useProjectStore();

  useEffect(() => {
    if (id && typeof id === 'string') {
      setProjectId(id);
      getProject(id).then(p => {
        if (!p) {
          console.warn('Project not found (404), but skipping redirect for debugging.');
          return;
        }
        setProjectName(p.name);
      }).catch((err) => {
        console.error('Failed to load project details:', err);
      });
    }
  }, [id, setProjectId, setProjectName, router]);

  const navItems = [
    { name: 'Discovery', path: `/projects/${id}/discovery`, icon: Search },
    { name: 'Requirements', path: `/projects/${id}/requirements`, icon: FileText },
    { name: 'Analysis', path: `/projects/${id}/analysis`, icon: BrainCircuit },
    { name: 'Test Planning', path: `/projects/${id}/planning`, icon: ListTodo },
    { name: 'Execution Run', path: `/projects/${id}/run`, icon: PlayCircle },
    { name: 'Pentest', path: `/projects/${id}/pentest`, icon: Crosshair },
    { name: 'Reports', path: `/projects/${id}/reports/consolidated`, icon: BarChart3 },
    { name: 'Traceability (RTM)', path: `/projects/${id}/reports/rtm`, icon: Network },
    { name: 'Regression', path: `/projects/${id}/regression`, icon: ShieldAlert },
    { name: 'Settings', path: `/projects/${id}/settings`, icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-bg-page flex text-on-surface">
      {/* Sidebar */}
      <aside className="w-64 bg-bg-surface border-r border-border-light flex flex-col">
        <div className="h-[52px] border-b border-border-light flex items-center px-4 gap-2 cursor-pointer" onClick={() => router.push('/dashboard')}>
          <div className="w-6 h-6 bg-primary-container rounded flex items-center justify-center text-white">
            <Bot size={14} />
          </div>
          <span className="font-semibold text-sm text-text-primary">Agentic Tester</span>
        </div>
        
        <div className="p-4 border-b border-border-light">
          <p className="text-xs text-text-tertiary mb-1 uppercase font-bold tracking-wider">Current Project</p>
          <h2 className="font-semibold truncate text-text-primary" title={projectName || 'Loading...'}>
            {projectName || 'Loading...'}
          </h2>
        </div>

        <nav className="flex-1 py-4 px-2 space-y-1">
          {navItems.map(item => {
            const isActive = pathname.startsWith(item.path);
            const Icon = item.icon;
            return (
              <button
                key={item.name}
                onClick={() => router.push(item.path)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  isActive 
                    ? 'bg-accent-light text-accent-text font-semibold' 
                    : 'text-text-secondary hover:bg-bg-hover hover:text-on-surface'
                }`}
              >
                <Icon size={16} />
                {item.name}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {children}
      </main>
    </div>
  );
}
