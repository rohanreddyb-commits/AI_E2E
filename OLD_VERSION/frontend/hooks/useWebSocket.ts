import { useEffect, useRef } from 'react';
import { useRunStore } from '../lib/store';
import { LogEvent } from '../lib/types';

const WS_BASE_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://127.0.0.1:8000';

export function useWebSocket(runId: string | null) {
  const addLog = useRunStore((state) => state.addLog);
  const setStatus = useRunStore((state) => state.setStatus);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!runId) return;

    const wsUrl = `${WS_BASE_URL}/ws/${runId}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const logData = JSON.parse(event.data) as LogEvent;
        
        // Feed to Zustand store
        addLog(logData);

        // Update overall run status reactively
        if (logData.type === 'complete') {
          setStatus('completed');
        } else if (logData.type === 'error') {
          setStatus('failed');
        }
      } catch (err) {
        console.error('Failed to parse WebSocket message:', err);
      }
    };

    ws.onclose = () => {
      wsRef.current = null;
    };

    ws.onerror = (err) => {
      console.error('WebSocket connection error:', err);
    };

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [runId, addLog, setStatus]);
}
