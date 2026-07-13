'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { getDiscoverStatus } from '@/lib/api';
import { useProjectStore } from '@/lib/store';
import { Activity, LayoutTemplate, Link2, MousePointerClick, CheckSquare } from 'lucide-react';

export default function DiscoveryPage() {
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { discoveryModel, setDiscoveryModel } = useProjectStore();

  useEffect(() => {
    let interval: any;

    const fetchStatus = async () => {
      try {
        if (typeof id !== 'string') return;
        const res = await getDiscoverStatus(id);
        if (res.discoveryModel) {
          setDiscoveryModel(res.discoveryModel);
          setLoading(false);
          clearInterval(interval);
        }
      } catch (err: any) {
        // Just keep polling if it fails (it might be crawling)
        console.warn('Discovery status fetch failed:', err.message);
      }
    };

    fetchStatus();
    // Poll every 3 seconds while loading
    if (loading) {
      interval = setInterval(fetchStatus, 3000);
    }

    return () => clearInterval(interval);
  }, [id, loading, setDiscoveryModel]);

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center h-full">
        <Activity size={48} className="animate-spin text-primary-container mb-6" />
        <h2 className="text-2xl font-bold mb-2">Analyzing Application</h2>
        <p className="text-text-secondary">Crawling target URL and building the AI knowledge base...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8">
        <div className="bg-fail-bg text-fail p-4 rounded-lg">{error}</div>
      </div>
    );
  }

  const elements: any = discoveryModel?.interactiveElements || {};
  
  return (
    <div className="flex-1 overflow-y-auto p-8">
      <header className="mb-8 border-b border-border-light pb-4">
        <h1 className="text-2xl font-bold text-text-primary">Discovery Results</h1>
        <p className="text-text-secondary mt-1">Application elements mapped and categorized.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">
        <StatCard icon={MousePointerClick} title="Buttons" count={elements.buttons?.length || 0} color="text-blue-400" />
        <StatCard icon={LayoutTemplate} title="Form Inputs" count={elements.forms?.length || 0} color="text-green-400" />
        <StatCard icon={Link2} title="Links" count={elements.links?.length || 0} color="text-purple-400" />
        <StatCard icon={CheckSquare} title="Auth / Login" count={elements.auth?.length || 0} color="text-orange-400" />
      </div>

      <div className="bg-bg-surface border border-border-light rounded-xl overflow-hidden shadow-sm">
        <div className="bg-bg-subtle p-4 border-b border-border-light">
          <h3 className="font-semibold text-lg text-text-primary">Discovered Elements Overview</h3>
        </div>
        <div className="p-6">
          <pre className="bg-gray-900 text-green-400 p-4 rounded-lg overflow-x-auto text-xs font-mono max-h-96">
            {JSON.stringify(elements, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, title, count, color }: { icon: any, title: string, count: number, color: string }) {
  return (
    <div className="bg-bg-surface border border-border-light p-6 rounded-xl flex items-center gap-4">
      <div className={`p-3 rounded-lg bg-bg-subtle ${color}`}>
        <Icon size={24} />
      </div>
      <div>
        <h4 className="text-text-secondary text-sm font-medium">{title}</h4>
        <p className="text-2xl font-bold text-text-primary">{count}</p>
      </div>
    </div>
  );
}
