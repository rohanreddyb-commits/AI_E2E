"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useRunStore } from '../lib/store';
import { startRun as apiStartRun, stopRun as apiStopRun } from '../lib/api';
import { RunConfig } from '../lib/types';

export function useTestRun() {
  const router = useRouter();
  const { runId, status, setRunId, setStatus, setScenarios, clearLogs, resetStore } = useRunStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startTestRun = async (config: RunConfig) => {
    setLoading(true);
    setError(null);
    clearLogs();
    
    try {
      const response = await apiStartRun(config);
      setRunId(response.runId);
      setScenarios(response.scenarios);
      setStatus('running');
      
      // Redirect to the live execution dashboard
      router.push(`/run/${response.runId}`);
    } catch (err: any) {
      setError(err.message || 'An error occurred starting the test run');
      setStatus('idle');
    } finally {
      setLoading(false);
    }
  };

  const stopTestRun = async () => {
    if (!runId) return;
    try {
      await apiStopRun(runId);
      setStatus('stopped');
    } catch (err: any) {
      console.error('Failed to stop run:', err);
    }
  };

  return {
    startTestRun,
    stopTestRun,
    loading,
    error,
    runId,
    status,
    resetStore
  };
}
