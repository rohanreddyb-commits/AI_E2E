import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import cors from 'cors';

import apiRouter from './routes/api.js';
import { setupWsServer } from './ws/liveLog.js';
import './db/sqlite.js'; // Ensure database connection initializes and runs migrations

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ?? 8000;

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

// Setup HTTP server
const server = http.createServer(app);

// Attach the WebSocket log live streaming server
setupWsServer(server);

// Start the server
server.listen(PORT, () => {
  console.log(`[Server] Unisys Backend Node.js listening on http://localhost:${PORT}`);
  console.log(`[Server] WebSockets connected on ws://localhost:${PORT}`);
});

export { app, server };
