import { useEffect, useRef } from 'react';
import { useRunStore } from '../lib/store';
import { LogEvent } from '../lib/types';

export function useWebSocket(runId: string | null) {
  const addLog = useRunStore((state) => state.addLog);
  const setStatus = useRunStore((state) => state.setStatus);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const shouldReconnectRef = useRef(true);
  const MAX_RECONNECT_ATTEMPTS = 5;

  useEffect(() => {
    if (!runId) return;

    shouldReconnectRef.current = true;

    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    function connect() {
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch (_) {}
      }

      // Derive WebSocket URL from env var (set in .env.local as NEXT_PUBLIC_WS_URL)
      // Falls back to ws://127.0.0.1:8001 — separate port from HTTP API (8000)
      const wsBase = process.env.NEXT_PUBLIC_WS_URL || 'ws://127.0.0.1:8001';
      const wsBaseUrl = new URL(wsBase);

      // On retry attempts, rotate loopback identifiers to handle IPv4/IPv6 binding differences
      let host = wsBaseUrl.hostname;
      if (reconnectAttemptsRef.current === 1) host = '127.0.0.1';
      if (reconnectAttemptsRef.current === 2) host = 'localhost';

      const protocol = wsBaseUrl.protocol;
      const port = wsBaseUrl.port;
      const wsUrl = `${protocol}//${host}:${port}/ws/${runId}`;

      console.log(`[WS] Connecting to ${wsUrl} (Attempt ${reconnectAttemptsRef.current + 1}/${MAX_RECONNECT_ATTEMPTS})`);
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (wsRef.current !== ws) return;
        console.log(`[WS] Connected successfully to ${wsUrl}`);
        reconnectAttemptsRef.current = 0;
      };

      ws.onmessage = (event) => {
        if (wsRef.current !== ws) return;
        try {
          const rawData = JSON.parse(event.data);

          // Verify that this message is intended for the currently active runId
          if (rawData.runId && rawData.runId !== runId) {
            return;
          }

          // Detect screencast events and direct them to the canvas frame state
          if (rawData.type === 'screencast' && rawData.screencast) {
            useRunStore.getState().setScreencastFrame(rawData.screencast);
            return;
          }

          const logText = rawData.log || '';
          const rawRunId = rawData.runId || runId;

          // Parse visual step telemetry markers from console stdout
          const runningStepMatch = logText.match(/running step flow_(\w+) step_(\w+)/i);
          if (runningStepMatch) {
            const stepId = runningStepMatch[2];
            useRunStore.getState().updateStepStatus(stepId, 'running');
          }

          const passedStepMatch = logText.match(/passed step flow_(\w+) step_(\w+)/i);
          if (passedStepMatch) {
            const stepId = passedStepMatch[2];
            useRunStore.getState().updateStepStatus(stepId, 'pass');
          }

          const failedStepMatch = logText.match(/failed step flow_(\w+)/i);
          if (failedStepMatch) {
            const flowId = failedStepMatch[1];
            const matchingFlow = useRunStore.getState().flows.find(f => f.id === flowId);
            if (matchingFlow) {
              // Mark any active running step as failed
              const activeStep = matchingFlow.steps?.find(s => useRunStore.getState().stepStatuses[s.id] === 'running');
              if (activeStep) {
                useRunStore.getState().updateStepStatus(activeStep.id, 'fail');
              }
            }
          }

          // Determine log status from string flags
          let status: 'idle' | 'running' | 'pass' | 'warn' | 'fail' = 'idle';
          if (logText.includes('✓') || logText.includes(' passed ') || logText.includes('passed (')) {
            status = 'pass';
          } else if (logText.includes('✘') || logText.includes('failed') || logText.includes('Error:')) {
            status = 'fail';
          } else if (logText.includes('›') || logText.includes('Running')) {
            status = 'running';
          }

          // Identify scenario matching this output
          let testId = 'global';
          const scenarioMatch = logText.match(/scenario_(\d+)/i);
          if (scenarioMatch) {
            const num = scenarioMatch[1];
            const currentScenarios = useRunStore.getState().scenarios;
            const matchingScenario = currentScenarios.find(s => 
              s.id.includes(`scenario_${num}`) || 
              s.id.includes(`scenario_0${num}`) || 
              s.id.includes(num)
            );
            if (matchingScenario) {
              testId = matchingScenario.id;
            }
          }

          const logEvent: LogEvent = {
            type: 'log',
            testId,
            testName: scenarioMatch ? `Scenario ${scenarioMatch[1]}` : 'System Log',
            step: logText.trim(),
            status,
            timestamp: new Date().toISOString()
          };

          // Feed to Zustand store
          addLog(logEvent);

          // Update overall run status reactively
          if (logText.includes('passed') || logText.includes('failed') || logText.includes('Compiling bug diagnostics') || logText.includes('Run finalized')) {
            if (logText.includes('failed')) {
              setStatus('failed');
            } else {
              setStatus('completed');
            }
          }
        } catch (err) {
          console.error('Failed to parse WebSocket message:', err);
        }
      };

      ws.onclose = (event) => {
        if (wsRef.current !== ws) return;
        wsRef.current = null;
        if (!shouldReconnectRef.current) return;

        if (!event.wasClean && reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS) {
          const delay = 3000;
          console.warn(`[WS] Connection closed unexpectedly. Reconnecting in ${delay}ms...`);
          reconnectTimeoutRef.current = setTimeout(() => {
            if (!shouldReconnectRef.current) return;
            reconnectAttemptsRef.current += 1;
            connect();
          }, delay);
        }
      };

      ws.onerror = () => {
        if (wsRef.current !== ws) return;

        // Browser WebSocket error events intentionally expose very little detail.
        // Keep this as a warning to avoid noisy dev overlays for transient failures.
        console.warn(`[WS] Connection error during attempt ${reconnectAttemptsRef.current + 1}/${MAX_RECONNECT_ATTEMPTS}`);
      };
    }

    connect();

    return () => {
      shouldReconnectRef.current = false;

      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch (_) {}
        wsRef.current = null;
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
    };
  }, [runId, addLog, setStatus]);
}
