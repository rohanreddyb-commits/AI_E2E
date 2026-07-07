"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useRunStore } from '../lib/store';
import { startDiscovery as apiStartDiscovery } from '../lib/api';
import { RunConfig } from '../lib/types';

export function useTestRun() {
  const router = useRouter();
  const { runId, status, setRunId, setRunUrl, setStatus, clearLogs, resetStore } = useRunStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startTestRun = async (config: RunConfig) => {
    setLoading(true);
    setError(null);
    clearLogs();
    
    try {
      const response = await apiStartDiscovery(config.url, config.auth);
      setRunId(response.runId);
      setRunUrl(config.url);
      setStatus('idle');
      
      // Redirect to the requirements capture page
      router.push(`/requirements`);
    } catch (err: any) {
      setError(err.message || 'An error occurred starting discovery');
      setStatus('idle');
    } finally {
      setLoading(false);
    }
  };

  return {
    startTestRun,
    loading,
    error,
    runId,
    status,
    resetStore
  };
}
