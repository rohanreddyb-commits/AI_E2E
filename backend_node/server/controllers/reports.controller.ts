import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import db from '../db/sqlite.js';
import { buildRunReportHtml } from '../services/reportHtmlBuilder.js';
import { generateRunReportExport } from '../services/reportExporter.js';

const router = Router();

// GET /api/projects/:id/reports
router.get('/projects/:id/reports', async (req, res) => {
  try {
    // Find all runs for this project
    const runs = await db.prepare('SELECT id FROM runs WHERE project_id = ?').all(req.params.id) as any[];
    if (runs.length === 0) return res.json([]);

    const runIds = runs.map(r => r.id);
    const placeholders = runIds.map(() => '?').join(',');
    
    // Fetch consolidated reports for these runs and mapping run status as overall_status
    const reports = await db.prepare(`
      SELECT cr.*, r.status as overall_status 
      FROM consolidated_reports cr
      JOIN runs r ON cr.run_id = r.id
      WHERE cr.run_id IN (${placeholders}) 
      ORDER BY cr.generated_at DESC
    `).all(...runIds);
    
    res.json(reports);
  } catch (err: any) {
    console.error('Failed to fetch reports:', err);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

// GET /api/run-test-cases/:id/report
router.get('/run-test-cases/:id/report', async (req, res) => {
  try {
    const report = await db.prepare('SELECT * FROM test_case_reports WHERE run_test_case_id = ?').get(req.params.id);
    if (!report) {
      return res.status(404).json({ error: 'Test case report not found' });
    }
    res.json(report);
  } catch (err: any) {
    console.error('Failed to fetch test case report:', err);
    res.status(500).json({ error: 'Failed to fetch test case report' });
  }
});

// GET /api/runs/:id/consolidated-report
router.get('/runs/:id/consolidated-report', async (req, res) => {
  try {
    const report = await db.prepare(`
      SELECT cr.*, r.status as overall_status 
      FROM consolidated_reports cr
      JOIN runs r ON cr.run_id = r.id
      WHERE cr.run_id = ?
    `).get(req.params.id);
    if (!report) {
      return res.status(404).json({ error: 'Consolidated report not found' });
    }
    res.json(report);
  } catch (err: any) {
    console.error('Failed to fetch consolidated report:', err);
    res.status(500).json({ error: 'Failed to fetch consolidated report' });
  }
});

// GET /api/runs/:runId/videos/:videoFile/download
router.get('/runs/:runId/videos/:videoFile/download', (req, res) => {
  const { runId, videoFile } = req.params;
  const reportsDir = path.resolve(process.cwd(), 'reports');
  // Handle both bare runId and prefixed runId depending on frontend usage
  const runDir = runId.startsWith('run-') ? runId : `run-${runId}`;
  const filePath = path.join(reportsDir, runDir, videoFile);

  if (!fs.existsSync(filePath)) {
    return res.status(404).send('Video not found');
  }

  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const range = req.headers.range;

  // Set CORS headers for cross-origin video download
  const allowedOrigin = process.env.FRONTEND_URL || 'http://localhost:3000';
  res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Expose-Headers', 'Content-Range, Content-Length, Accept-Ranges');
  res.setHeader('Content-Type', 'video/webm');
  res.setHeader('Accept-Ranges', 'bytes');

  if (range) {
    // Handle byte-range requests for browser video seeking
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    const chunkSize = end - start + 1;

    res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
    res.setHeader('Content-Length', chunkSize);
    res.status(206);

    const stream = fs.createReadStream(filePath, { start, end });
    stream.pipe(res);
  } else {
    // Trigger download with Content-Disposition
    res.setHeader('Content-Length', fileSize);
    res.setHeader('Content-Disposition', `attachment; filename="${videoFile}"`);
    fs.createReadStream(filePath).pipe(res);
  }
});


// GET /api/runs/:id/download-report
router.get('/runs/:id/download-report', async (req, res) => {
  const { id: runId } = req.params;
  try {
    const htmlContent = await buildRunReportHtml(runId);
    res.setHeader('Content-Type', 'text/html');
    res.setHeader('Content-Disposition', `attachment; filename="execution-report-${runId}.html"`);
    res.send(htmlContent);
  } catch (err: any) {
    console.error('Failed to generate downloadable report:', err);
    if (err.message === 'Run not found') return res.status(404).send('Run not found');
    res.status(500).send('Failed to generate downloadable report');
  }
});

// GET /api/runs/:id/export?format=pdf|xlsx
router.get('/runs/:id/export', async (req, res) => {
  const { id: runId } = req.params;
  const format = (req.query.format as string) === 'pdf' ? 'pdf' : 'xlsx';
  try {
    const { buffer, filename, contentType } = await generateRunReportExport(runId, format);
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  } catch (err: any) {
    console.error('[API] Failed to export run report:', err);
    if (err.message === 'Run not found') return res.status(404).json({ error: 'Run not found' });
    res.status(500).json({ error: 'Failed to export run report' });
  }
});

export default router;
