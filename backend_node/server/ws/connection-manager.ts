import WebSocket from 'ws';
import { EventEmitter } from 'events';

interface ConnectionInfo {
  ws: WebSocket;
  runId?: string;
  userId?: string;
  lastPing: number;
  lastPong: number;
  isAlive: boolean;
  subscriptions: Set<string>;
}

export class WebSocketConnectionManager extends EventEmitter {
  private connections: Map<string, ConnectionInfo> = new Map();
  private readonly HEARTBEAT_INTERVAL = 30000;
  private readonly CONNECTION_TIMEOUT = 60000;
  private heartbeatTimer: NodeJS.Timeout | null = null;
  
  constructor() {
    super();
    this.startHeartbeat();
  }
  
  private startHeartbeat() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
    }
    
    this.heartbeatTimer = setInterval(() => {
      this.pingAllConnections();
    }, this.HEARTBEAT_INTERVAL);
  }
  
  private async pingAllConnections() {
    const now = Date.now();
    const deadConnections: string[] = [];
    
    for (const [sessionId, info] of this.connections) {
      // Check if connection is stale
      if (info.lastPong < now - this.CONNECTION_TIMEOUT) {
        console.log(`[WS] Connection ${sessionId} timed out`);
        deadConnections.push(sessionId);
        continue;
      }
      
      // Send ping
      if (info.ws.readyState === WebSocket.OPEN) {
        try {
          info.ws.send(JSON.stringify({ type: 'ping', timestamp: now }));
          info.lastPing = now;
        } catch (error) {
          console.error(`[WS] Failed to ping ${sessionId}:`, error);
          deadConnections.push(sessionId);
        }
      } else {
        deadConnections.push(sessionId);
      }
    }
    
    // Clean up dead connections
    for (const sessionId of deadConnections) {
      this.removeConnection(sessionId);
    }
  }
  
  addConnection(sessionId: string, ws: WebSocket, metadata: { runId?: string; userId?: string } = {}) {
    // If connection already exists, close it
    if (this.connections.has(sessionId)) {
      this.removeConnection(sessionId);
    }
    
    const info: ConnectionInfo = {
      ws,
      runId: metadata.runId,
      userId: metadata.userId,
      lastPing: Date.now(),
      lastPong: Date.now(),
      isAlive: true,
      subscriptions: new Set()
    };
    
    this.connections.set(sessionId, info);
    
    // Set up message handler
    ws.on('message', (data) => {
      this.handleMessage(sessionId, data);
    });
    
    // Set up close handler
    ws.on('close', () => {
      this.removeConnection(sessionId);
    });
    
    // Set up error handler
    ws.on('error', (error) => {
      console.error(`[WS] Error on connection ${sessionId}:`, error);
    });
    
    // Send connection acknowledgment
    this.sendTo(sessionId, {
      type: 'connected',
      sessionId,
      timestamp: new Date().toISOString()
    });
    
    this.emit('connection', { sessionId, ...metadata });
    
    console.log(`[WS] Connection ${sessionId} added (${this.connections.size} total)`);
  }
  
  private handleMessage(sessionId: string, data: WebSocket.Data) {
    try {
      const message = JSON.parse(data.toString());
      const info = this.connections.get(sessionId);
      
      if (!info) return;
      
      switch (message.type) {
        case 'pong':
          info.lastPong = Date.now();
          info.isAlive = true;
          break;
          
        case 'subscribe':
          if (message.channel) {
            info.subscriptions.add(message.channel);
            this.sendTo(sessionId, {
              type: 'subscribed',
              channel: message.channel
            });
          }
          break;
          
        case 'unsubscribe':
          if (message.channel) {
            info.subscriptions.delete(message.channel);
          }
          break;
          
        default:
          // Forward other messages to event handlers
          this.emit('message', { sessionId, message });
      }
    } catch (error) {
      console.error(`[WS] Failed to parse message from ${sessionId}:`, error);
    }
  }
  
  removeConnection(sessionId: string) {
    const info = this.connections.get(sessionId);
    if (info) {
      try {
        if (info.ws.readyState === WebSocket.OPEN) {
          info.ws.close();
        }
      } catch (error) {
        // Ignore close errors
      }
      this.connections.delete(sessionId);
      this.emit('disconnection', { sessionId });
      console.log(`[WS] Connection ${sessionId} removed (${this.connections.size} remaining)`);
    }
  }
  
  sendTo(sessionId: string, message: any) {
    const info = this.connections.get(sessionId);
    if (!info || info.ws.readyState !== WebSocket.OPEN) {
      return false;
    }
    
    try {
      info.ws.send(JSON.stringify(message));
      return true;
    } catch (error) {
      console.error(`[WS] Failed to send to ${sessionId}:`, error);
      return false;
    }
  }
  
  broadcastToRun(runId: string, message: any) {
    let sent = 0;
    const payload = JSON.stringify({
      ...message,
      runId,
      timestamp: new Date().toISOString()
    });
    
    for (const [sessionId, info] of this.connections) {
      if (info.runId === runId && info.ws.readyState === WebSocket.OPEN) {
        try {
          info.ws.send(payload);
          sent++;
        } catch (error) {
          console.error(`[WS] Failed to broadcast to ${sessionId}:`, error);
        }
      }
    }
    
    return sent;
  }
  
  broadcastToAll(message: any) {
    let sent = 0;
    const payload = JSON.stringify({
      ...message,
      timestamp: new Date().toISOString()
    });
    
    for (const [sessionId, info] of this.connections) {
      if (info.ws.readyState === WebSocket.OPEN) {
        try {
          info.ws.send(payload);
          sent++;
        } catch (error) {
          console.error(`[WS] Failed to broadcast to ${sessionId}:`, error);
        }
      }
    }
    
    return sent;
  }
  
  getConnectionStats() {
    return {
      total: this.connections.size,
      alive: Array.from(this.connections.values()).filter(i => i.isAlive).length,
      byRun: Array.from(this.connections.values()).reduce((acc, info) => {
        if (info.runId) {
          acc[info.runId] = (acc[info.runId] || 0) + 1;
        }
        return acc;
      }, {} as Record<string, number>)
    };
  }
  
  shutdown() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    
    // Close all connections
    for (const [sessionId] of this.connections) {
      this.removeConnection(sessionId);
    }
  }
}

export const wsManager = new WebSocketConnectionManager();
