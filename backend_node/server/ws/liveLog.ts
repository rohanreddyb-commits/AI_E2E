import { WebSocketServer, WebSocket } from 'ws';
import http from 'http';
import { scrubSecrets } from '../services/pentest/secretScrub.js';

// Map of runId -> Set of WebSockets
const clientsByRun = new Map<string, Set<WebSocket>>();

/**
 * Attaches the WebSocket server to the Express HTTP server upgrade event.
 */
export function setupWsServer(server: http.Server): void {
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    // Only handle WebSocket connections to /ws/ path
    if (request.url?.includes('/ws/')) {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  wss.on('connection', (ws, request) => {
    const url = request.url || '';
    const match = url.match(/\/ws\/([^/?#]+)/);
    const runId = match ? match[1] : null;

    if (!runId) {
      console.log('[WS] Connection closed: Missing runId in URL', url);
      ws.close(1008, 'Missing runId');
      return;
    }

    if (!clientsByRun.has(runId)) {
      clientsByRun.set(runId, new Set());
    }
    clientsByRun.get(runId)!.add(ws);
    console.log(`[WS] Client connected for run ${runId}. Active runs:`, clientsByRun.size);

    ws.on('close', () => {
      const runClients = clientsByRun.get(runId);
      if (runClients) {
        runClients.delete(ws);
        if (runClients.size === 0) {
          clientsByRun.delete(runId);
        }
      }
      console.log(`[WS] Client disconnected for run ${runId}.`);
    });

    ws.on('error', (err) => {
      console.error(`[WS] Client connection error for run ${runId}:`, err);
      const runClients = clientsByRun.get(runId);
      if (runClients) {
        runClients.delete(ws);
        if (runClients.size === 0) {
          clientsByRun.delete(runId);
        }
      }
    });
  });
}

/**
 * Broadcasts stdout execution logs of a run to all connected clients.
 */
export function broadcastLogToWebSocket(runId: string, message: string): void {
  const payload = JSON.stringify({
    runId,
    log: message,
  });

  const runClients = clientsByRun.get(runId);
  if (runClients) {
    for (const client of runClients) {
      if (client.readyState === WebSocket.OPEN) {
        try {
          client.send(payload);
        } catch (err) {
          console.error(`[WS] Error sending log packet to client:`, err);
        }
      }
    }
  }
}

/**
 * Broadcasts base64 screenshots (CDP screencast frames) of a run to all connected clients.
 */
export function broadcastScreencastToWebSocket(runId: string, base64Frame: string): void {
  const payload = JSON.stringify({
    runId,
    type: 'screencast',
    screencast: base64Frame,
  });

  const runClients = clientsByRun.get(runId);
  if (runClients) {
    for (const client of runClients) {
      if (client.readyState === WebSocket.OPEN) {
        try {
          client.send(payload);
        } catch (err) {
          console.error(`[WS] Error sending screencast frame to client:`, err);
        }
      }
    }
  }
}

/**
 * Broadcasts console logs of a run to all connected clients.
 */
export function broadcastConsoleToWebSocket(runId: string, message: string): void {
  const payload = JSON.stringify({
    runId,
    type: 'console',
    log: message,
  });

  const runClients = clientsByRun.get(runId);
  if (runClients) {
    for (const client of runClients) {
      if (client.readyState === WebSocket.OPEN) {
        try {
          client.send(payload);
        } catch (err) {
          console.error(`[WS] Error sending console packet to client:`, err);
        }
      }
    }
  }
}

/**
 * Broadcasts network requests of a run to all connected clients.
 */
export function broadcastNetworkToWebSocket(runId: string, message: string): void {
  const payload = JSON.stringify({
    runId,
    type: 'network',
    log: message,
  });

  const runClients = clientsByRun.get(runId);
  if (runClients) {
    for (const client of runClients) {
      if (client.readyState === WebSocket.OPEN) {
        try {
          client.send(payload);
        } catch (err) {
          console.error(`[WS] Error sending network packet to client:`, err);
        }
      }
    }
  }
}

/**
 * Broadcasts live scratchpad state updates of a run to all connected clients.
 */
export function broadcastScratchpadToWebSocket(runId: string, scratchpad: any): void {
  const payload = JSON.stringify({
    runId,
    type: 'scratchpad',
    scratchpad,
  });

  const runClients = clientsByRun.get(runId);
  if (runClients) {
    for (const client of runClients) {
      if (client.readyState === WebSocket.OPEN) {
        try {
          client.send(payload);
        } catch (err) {
          console.error(`[WS] Error sending scratchpad packet to client:`, err);
        }
      }
    }
  }
}

// ==========================================================================
// Agentic Pentest Module telemetry (Pentest TRD §9). Reuses this same
// runId-scoped `/ws/<runId>` connection set — no separate WS server or
// subscription mechanism. Every payload is scrubbed before it ever reaches
// the wire, since target-derived command output can end up in `message`/
// `evidence` and must never carry a credential that happened to appear there.
// ==========================================================================

function broadcastPentestEvent(runId: string, event: Record<string, unknown>): void {
  const payload = JSON.stringify(scrubSecrets({ ...event, runId }));
  const runClients = clientsByRun.get(runId);
  if (runClients) {
    for (const client of runClients) {
      if (client.readyState === WebSocket.OPEN) {
        try {
          client.send(payload);
        } catch (err) {
          console.error(`[WS] Error sending pentest event to client:`, err);
        }
      }
    }
  }
}

export function broadcastPentestTaskSelected(
  runId: string,
  evt: { taskId: string; kind: string; target: string; objective: string }
): void {
  broadcastPentestEvent(runId, { type: 'PENTEST_TASK_SELECTED', ...evt });
}

export function broadcastPentestCommand(
  runId: string,
  evt: { taskId: string; command: string; backend: string }
): void {
  broadcastPentestEvent(runId, { type: 'PENTEST_COMMAND', ...evt });
}

export function broadcastPentestLog(runId: string, evt: { level: 'info' | 'warn' | 'error'; message: string }): void {
  broadcastPentestEvent(runId, { type: 'PENTEST_LOG', ...evt });
}

export function broadcastPentestObservation(
  runId: string,
  evt: { taskId: string; evidence: string; kind: string }
): void {
  broadcastPentestEvent(runId, { type: 'PENTEST_OBSERVATION', ...evt });
}

export function broadcastPentestFinish(runId: string, evt: { status: string; basisIds: string[] }): void {
  broadcastPentestEvent(runId, { type: 'PENTEST_FINISH', ...evt });
}

export function broadcastPentestFailed(runId: string, evt: { reason: string }): void {
  broadcastPentestEvent(runId, { type: 'PENTEST_FAILED', ...evt });
}
