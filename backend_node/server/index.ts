import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import cors from 'cors';

import apiRouter from './routes/api.js';
import { setupWsServer } from './ws/liveLog.js';
import './db/postgres.js'; // Ensure database connection initializes and runs migrations

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT ?? 8000);
const WS_PORT = Number(process.env.WS_PORT ?? 8001);

app.use(cors());
app.use(express.json());

// Mount the test-runner API routes
app.use('/api', apiRouter);

// Serve static reports/screenshots/videos from the reports directory
const reportsDir = path.resolve(__dirname, '../reports');
app.use('/reports', express.static(reportsDir));

// Global Express error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('[Server Error]:', err);
  res.status(500).json({ error: err.message || 'Internal Server Error' });
});

// Setup API HTTP server
const server = http.createServer(app);

// Setup a SEPARATE HTTP server dedicated to WebSocket (on WS_PORT)
// This prevents port conflicts when the API server restarts via tsx watch
const wsHttpServer = http.createServer();
setupWsServer(wsHttpServer);

// Handle port-in-use errors gracefully (common with tsx watch restarts)
function onPortError(port: number) {
  return (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`\n[Server] ❌ Port ${port} is already in use.`);
      console.error(`[Server] Run this to free it:  Stop-Process -Id (Get-NetTCPConnection -LocalPort ${port} -State Listen | Select-Object -ExpandProperty OwningProcess) -Force`);
      process.exit(1);
    } else {
      throw err;
    }
  };
}

server.on('error', onPortError(PORT));
wsHttpServer.on('error', onPortError(WS_PORT));

// Start the API server
server.listen(PORT, () => {
  console.log(`[Server] Unisys Backend API listening on http://localhost:${PORT}`);
});

// Start the WebSocket server
wsHttpServer.listen(WS_PORT, () => {
  console.log(`[Server] WebSocket server listening on ws://localhost:${WS_PORT}`);
});

// Graceful shutdown — lets tsx watch fully kill this process before restarting
function shutdown() {
  console.log('\n[Server] Shutting down gracefully...');
  server.close();
  wsHttpServer.close();
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

export { app, server, wsHttpServer };
