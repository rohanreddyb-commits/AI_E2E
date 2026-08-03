import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import cors from 'cors';

import projectsRouter from './controllers/projects.controller.js';
import requirementsRouter from './controllers/requirements.controller.js';
import testPlansRouter from './controllers/testPlans.controller.js';
import workflowsRouter from './controllers/workflows.controller.js';
import runsRouter from './controllers/runs.controller.js';
import reportsRouter from './controllers/reports.controller.js';
import pentestRouter from './controllers/pentest.controller.js';
import rtmRouter from './controllers/rtm.controller.js';
import governanceRouter from './controllers/governance.controller.js';
import artifactsRouter from './controllers/artifacts.controller.js';
import { healthRouter } from './routes/health.js';
import { securityMiddleware } from './middleware/security.js';
import { setupWsServer } from './ws/liveLog.js';
import db from './db/sqlite.js'; // Ensure database connection initializes and runs migrations
import { generateSpecCode } from './services/specWriter.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT ?? 8000);
const WS_PORT = Number(process.env.WS_PORT ?? 8001);

app.use(securityMiddleware.helmet());
app.use(securityMiddleware.cors());
app.use(express.json());
app.use(securityMiddleware.apiLimiter);

// Mount the test-runner API routes
app.use('/api/projects', projectsRouter);
app.use('/api', requirementsRouter); // these have /projects/:id/...
app.use('/api', testPlansRouter); // these have /projects/:id/...
app.use('/api', workflowsRouter);
app.use('/api', runsRouter);
app.use('/api', reportsRouter);
app.use('/api', healthRouter);
app.use('/api', pentestRouter); // /projects/:id/pentest-runs, /pentest-runs/:id/*, /pentest/*
app.use('/api', rtmRouter); // /projects/:id/rtm/*
app.use('/api', governanceRouter); // /projects/:id/requirements-catalog, /requirements-catalog/:id/*, /projects/:id/governance/*
app.use('/api', artifactsRouter); // /runs/:id/artifacts, /test-cases/:id/artifacts

// Serve static reports/screenshots/videos from the reports directory
// with proper CORS + Content-Type headers for video streaming/playback
const reportsDir = path.resolve(__dirname, '../reports');
app.use('/reports', (req: express.Request, res: express.Response, next: express.NextFunction) => {
  // Explicitly allow the frontend origin so the browser can load media
  const allowedOrigin = process.env.FRONTEND_URL || 'http://localhost:3000';
  res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Headers', 'Range, Content-Type');
  res.setHeader('Access-Control-Expose-Headers', 'Content-Range, Content-Length, Accept-Ranges');
  // Allow byte-range requests so the HTML5 <video> element can seek/stream
  res.setHeader('Accept-Ranges', 'bytes');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
}, express.static(reportsDir, {
  setHeaders(res, filePath) {
    if (filePath.endsWith('.webm')) {
      res.setHeader('Content-Type', 'video/webm');
    } else if (filePath.endsWith('.mp4')) {
      res.setHeader('Content-Type', 'video/mp4');
    } else if (filePath.endsWith('.png') || filePath.endsWith('.jpg')) {
      res.setHeader('Content-Type', filePath.endsWith('.png') ? 'image/png' : 'image/jpeg');
    }
  }
}));

// Endpoint for downloading recorded execution video files with attachment headers
app.get('/api/reports/download-video', (req: express.Request, res: express.Response) => {
  const rawPath = (req.query.path as string || '').replace(/^\/reports\//, '').replace(/^\/+/, '');
  if (!rawPath) {
    return res.status(400).json({ error: 'Missing video path parameter' });
  }

  const reportsDir = path.resolve(__dirname, '../reports');
  const fullPath = path.resolve(reportsDir, rawPath);

  // Security check: ensure path is inside reportsDir and file exists
  if (!fullPath.startsWith(reportsDir) || !fs.existsSync(fullPath)) {
    return res.status(404).json({ error: 'Video file not found' });
  }

  const filename = path.basename(fullPath);
  res.setHeader('Content-Type', 'video/webm');
  res.download(fullPath, filename, (err) => {
    if (err && !res.headersSent) {
      res.status(500).json({ error: 'Failed to stream video file' });
    }
  });
});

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

async function migrateStaleSpecs() {
  console.log('[Migration] Checking for stale database compiled specs...');
  try {
    const approvedWorkflows = await db.prepare(`
      SELECT w.id, w.blocks, w.compiled_spec_path as code, tc.title as name, tc.id as test_case_id
      FROM workflows w
      JOIN test_cases tc ON w.test_case_id = tc.id
      WHERE w.status = 'approved' AND w.compiled_spec_path IS NOT NULL
    `).all() as any[];

    let migratedCount = 0;
    for (const wf of approvedWorkflows) {
      if (wf.code && !wf.code.includes('executeActionWithHealing(page, {')) {
        console.log(`[Migration] Stale spec detected for workflow ${wf.id}. Regenerating spec code...`);
        const blocks = typeof wf.blocks === 'string' ? JSON.parse(wf.blocks) : (wf.blocks || []);
        const mappedScenario = {
          id: wf.test_case_id,
          name: wf.name,
          steps: blocks.map((b: any) => ({
            action: b.block_type,
            target: b.target_selector || '',
            value: b.value,
            assertion: b.assertion,
            description: b.description || ''
          }))
        };
        const updatedCode = await generateSpecCode(mappedScenario as any);
        await db.prepare('UPDATE workflows SET compiled_spec_path = ? WHERE id = ?').run(updatedCode, wf.id);
        migratedCount++;
      }
    }
    console.log(`[Migration] Database spec migration completed. Migrated ${migratedCount} stale specs.`);
  } catch (err: any) {
    console.error('[Migration] Failed to migrate stale specs:', err.message);
  }
}

// Start the API server
server.listen(PORT, () => {
  console.log(`[Server] Unisys Backend API listening on http://localhost:${PORT}`);
  migrateStaleSpecs().catch(console.error);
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

// trigger restart
