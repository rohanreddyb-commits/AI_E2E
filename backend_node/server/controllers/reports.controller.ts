import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import db from '../db/postgres.js';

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
    const run = await db.prepare('SELECT * FROM runs WHERE id = ?').get(runId) as any;
    if (!run) {
      return res.status(404).send('Run not found');
    }

    const consolidated = await db.prepare('SELECT * FROM consolidated_reports WHERE run_id = ?').get(runId) as any;
    
    const testCases = await db.prepare(`
      SELECT rtc.*, w.blocks, tc.title as test_case_title 
      FROM run_test_cases rtc
      JOIN workflows w ON rtc.workflow_id = w.id
      JOIN test_cases tc ON rtc.test_case_id = tc.id
      WHERE rtc.run_id = ?
      ORDER BY rtc.sequence_order ASC
    `).all(runId) as any[];

    const testCasesFormatted = [];
    const reportsDir = process.env.REPORTS_DIR ?? './reports';

    for (const tc of testCases) {
      const report = await db.prepare('SELECT * FROM test_case_reports WHERE run_test_case_id = ?').get(tc.id) as any;
      const blocks = typeof tc.blocks === 'string' ? JSON.parse(tc.blocks) : (tc.blocks || []);
      const healedSelectors = report && report.healed_selectors 
        ? (typeof report.healed_selectors === 'string' ? JSON.parse(report.healed_selectors) : report.healed_selectors)
        : [];

      const formattedSteps = blocks.map((b: any, idx: number) => {
        const healEvent = healedSelectors.find((h: any) => h.stepIndex === idx);
        return {
          index: idx + 1,
          actionType: b.block_type || 'action',
          originalSelector: b.target_selector || '',
          value: b.value || '',
          description: b.description || `Execute ${b.block_type} on ${b.target_selector}`,
          isHealed: !!healEvent,
          healedSelector: healEvent ? healEvent.healedSelector : null,
          healingExplanation: healEvent ? healEvent.explanation : null
        };
      });

      // Read logs from disk
      let consoleLogContent = '';
      let networkLogContent = '';
      try {
        const consolePath = path.resolve(reportsDir, `run-${runId}`, `${tc.test_case_id}_console.log`);
        const networkPath = path.resolve(reportsDir, `run-${runId}`, `${tc.test_case_id}_network.log`);

        if (fs.existsSync(consolePath)) {
          consoleLogContent = fs.readFileSync(consolePath, 'utf8');
        }
        if (fs.existsSync(networkPath)) {
          networkLogContent = fs.readFileSync(networkPath, 'utf8');
        }
      } catch (err) {
        console.error('[Download Report] Failed to read log files:', err);
      }

      // Embed screenshots as Base64
      const embeddedScreenshots = [];
      const screenshotPaths = report && report.screenshots
        ? (typeof report.screenshots === 'string' ? JSON.parse(report.screenshots) : report.screenshots)
        : [];
      
      for (const srcPath of screenshotPaths) {
        try {
          const absPath = path.resolve(srcPath);
          if (fs.existsSync(absPath)) {
            const ext = path.extname(absPath).substring(1) || 'png';
            const base64 = fs.readFileSync(absPath, 'base64');
            embeddedScreenshots.push(`data:image/${ext};base64,${base64}`);
          } else {
            embeddedScreenshots.push(`/${srcPath.replace(/\\/g, '/')}`);
          }
        } catch (scErr) {
          console.error('[Download Report] Failed to embed screenshot:', scErr);
          embeddedScreenshots.push(`/${srcPath.replace(/\\/g, '/')}`);
        }
      }

      testCasesFormatted.push({
        id: tc.id,
        testCaseId: tc.test_case_id,
        title: tc.test_case_title,
        status: tc.status || 'unknown',
        startedAt: tc.started_at,
        finishedAt: tc.finished_at,
        steps: formattedSteps,
        consoleLogs: consoleLogContent,
        networkLogs: networkLogContent,
        screenshots: embeddedScreenshots
      });
    }

    // Build HTML template
    let testCasesHtml = '';
    for (const tc of testCasesFormatted) {
      let stepsRows = '';
      for (const s of tc.steps) {
        stepsRows += `
          <tr>
            <td><strong>${s.index}</strong></td>
            <td><code style="background: #27272a; padding: 2px 6px; border-radius: 4px;">${s.actionType}</code></td>
            <td><code>${s.originalSelector}</code></td>
            <td><code>${s.value || '-'}</code></td>
            <td>${s.description}</td>
            <td>
              ${s.isHealed ? `<span class="badge" style="background: rgba(99, 102, 241, 0.1); color: #818cf8; border: 1px solid rgba(99, 102, 241, 0.2);">Healed</span>
              <div class="healed-log">
                <strong>New Selector:</strong> <code>${s.healedSelector}</code><br/>
                <strong>Explanation:</strong> ${s.healingExplanation}
              </div>` : '<span style="color: #a1a1aa;">Direct execution</span>'}
            </td>
          </tr>
        `;
      }

      let screenshotsHtml = '';
      if (tc.screenshots.length > 0) {
        screenshotsHtml = `
          <div style="margin-top: 24px;">
            <h4 style="font-size: 14px; color: #e4e4e7; margin-bottom: 8px;">Execution Screenshots</h4>
            <div class="screenshot-grid">
              ${tc.screenshots.map((s: string) => `
                <div class="screenshot-item">
                  <a href="${s}" target="_blank">
                    <img src="${s}" alt="Execution Step Screenshot" />
                  </a>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      }

      let logsHtml = '';
      if (tc.consoleLogs || tc.networkLogs) {
        logsHtml = `
          <div style="margin-top: 24px; display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
            <div>
              <h4 style="font-size: 14px; color: #e4e4e7; margin-bottom: 8px;">Console Logs</h4>
              <div class="log-container" style="color: #fda4af;">${tc.consoleLogs || 'No logs captured.'}</div>
            </div>
            <div>
              <h4 style="font-size: 14px; color: #e4e4e7; margin-bottom: 8px;">Network Logs</h4>
              <div class="log-container">${tc.networkLogs || 'No network activity captured.'}</div>
            </div>
          </div>
        `;
      }

      testCasesHtml += `
        <div class="section-card">
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #27272a; padding-bottom: 12px; margin-bottom: 16px;">
            <h3 style="margin: 0; font-size: 16px; color: #ffffff;">${tc.title}</h3>
            <span class="badge badge-${tc.status === 'completed' ? 'passed' : 'failed'}">${tc.status}</span>
          </div>
          <p style="font-size: 12px; color: #a1a1aa;">
            Execution timeframe: ${tc.startedAt ? new Date(tc.startedAt).toLocaleString() : 'N/A'} - ${tc.finishedAt ? new Date(tc.finishedAt).toLocaleString() : 'N/A'}
          </p>
          
          <h4 style="font-size: 14px; color: #e4e4e7; margin-bottom: 8px;">Workflow Steps Execution Details</h4>
          <table class="steps-table">
            <thead>
              <tr>
                <th style="width: 50px;">Step</th>
                <th style="width: 80px;">Action</th>
                <th>Target Selector</th>
                <th>Value</th>
                <th>Description</th>
                <th>Self-Healing Outcomes</th>
              </tr>
            </thead>
            <tbody>
              ${stepsRows}
            </tbody>
          </table>

          ${screenshotsHtml}
          ${logsHtml}
        </div>
      `;
    }

    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>QA E2E Execution Report - Run #${runId}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background-color: #0c0c0e;
      color: #e4e4e7;
      margin: 0;
      padding: 40px;
    }
    .container {
      max-width: 1100px;
      margin: 0 auto;
    }
    .header {
      border-bottom: 1px solid #27272a;
      padding-bottom: 24px;
      margin-bottom: 32px;
    }
    .header h1 {
      font-size: 24px;
      margin: 0;
      color: #ffffff;
      font-weight: 700;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 16px;
      margin-top: 16px;
    }
    .meta-item {
      background-color: #18181b;
      border: 1px solid #27272a;
      border-radius: 8px;
      padding: 16px;
    }
    .meta-item label {
      display: block;
      font-size: 10px;
      color: #a1a1aa;
      text-transform: uppercase;
      font-weight: 600;
      margin-bottom: 4px;
    }
    .meta-item span {
      font-size: 14px;
      font-weight: 700;
      color: #f4f4f5;
    }
    .badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 9999px;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
    }
    .badge-passed {
      background-color: rgba(16, 185, 129, 0.1);
      color: #34d399;
      border: 1px solid rgba(16, 185, 129, 0.2);
    }
    .badge-failed {
      background-color: rgba(239, 68, 68, 0.1);
      color: #f87171;
      border: 1px solid rgba(239, 68, 68, 0.2);
    }
    .section-card {
      background-color: #18181b;
      border: 1px solid #27272a;
      border-radius: 12px;
      padding: 24px;
      margin-bottom: 32px;
    }
    .section-card h2 {
      font-size: 16px;
      margin-top: 0;
      margin-bottom: 16px;
      color: #f4f4f5;
    }
    .steps-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 16px;
    }
    .steps-table th, .steps-table td {
      padding: 12px 16px;
      text-align: left;
      border-bottom: 1px solid #27272a;
    }
    .steps-table th {
      background-color: #09090b;
      color: #a1a1aa;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
    }
    .steps-table td {
      font-size: 13px;
    }
    .healed-log {
      margin-top: 6px;
      font-size: 11px;
      color: #818cf8;
      background-color: rgba(99, 102, 241, 0.05);
      border-left: 3px solid #6366f1;
      padding: 8px 12px;
      border-radius: 0 4px 4px 0;
    }
    .log-container {
      background-color: #09090b;
      border: 1px solid #27272a;
      border-radius: 8px;
      padding: 12px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 11px;
      max-height: 250px;
      overflow-y: auto;
      white-space: pre-wrap;
      box-shadow: inset 0 2px 4px 0 rgba(0, 0, 0, 0.06);
    }
    .screenshot-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 16px;
      margin-top: 12px;
    }
    .screenshot-item img {
      width: 100%;
      border-radius: 6px;
      border: 1px solid #27272a;
      transition: transform 0.2s;
    }
    .screenshot-item img:hover {
      transform: scale(1.02);
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <h1>QA E2E Execution Report</h1>
        <span class="badge badge-${run.status === 'passed' || run.status === 'completed' ? 'passed' : 'failed'}">${run.status}</span>
      </div>
      <div style="font-size: 13px; color: #a1a1aa; margin-top: 6px;">Run ID: ${runId}</div>
      
      <div class="meta-grid">
        <div class="meta-item">
          <label>Triggered At</label>
          <span>${run.started_at ? new Date(run.started_at).toLocaleString() : 'N/A'}</span>
        </div>
        <div class="meta-item">
          <label>Completed At</label>
          <span>${run.completed_at ? new Date(run.completed_at).toLocaleString() : 'N/A'}</span>
        </div>
        <div class="meta-item">
          <label>Success Metrics</label>
          <span>${consolidated ? `${consolidated.pass_count} passed / ${consolidated.fail_count} failed` : 'N/A'}</span>
        </div>
      </div>
    </div>

    ${consolidated ? `
      <div class="section-card">
        <h2 style="color: #818cf8; margin-bottom: 12px;">AI Diagnostics & Analysis Insights</h2>
        <div style="margin-bottom: 16px;">
          <strong style="font-size: 13px; color: #e4e4e7; text-transform: uppercase;">Executive Summary</strong>
          <p style="font-size: 13px; color: #a1a1aa; margin-top: 4px; line-height: 1.6;">${consolidated.executive_summary || 'N/A'}</p>
        </div>
        <div style="margin-bottom: 16px;">
          <strong style="font-size: 13px; color: #e4e4e7; text-transform: uppercase;">AI Core Insights</strong>
          <p style="font-size: 13px; color: #a1a1aa; margin-top: 4px; line-height: 1.6;">${consolidated.ai_insights || 'N/A'}</p>
        </div>
        ${consolidated.root_cause_analysis && consolidated.root_cause_analysis !== 'No failures detected.' ? `
          <div style="margin-bottom: 16px;">
            <strong style="font-size: 13px; color: #f87171; text-transform: uppercase;">Root Cause Analysis (RCA)</strong>
            <pre style="font-family: inherit; font-size: 13px; color: #fca5a5; margin-top: 4px; line-height: 1.6; white-space: pre-wrap;">${consolidated.root_cause_analysis}</pre>
          </div>
        ` : ''}
        ${consolidated.recommendations && consolidated.recommendations !== 'System is stable. Maintain current test coverage.' ? `
          <div>
            <strong style="font-size: 13px; color: #fbbf24; text-transform: uppercase;">Recommended Engineering Fixes</strong>
            <pre style="font-family: inherit; font-size: 13px; color: #fde047; margin-top: 4px; line-height: 1.6; white-space: pre-wrap;">${consolidated.recommendations}</pre>
          </div>
        ` : ''}
      </div>
    ` : ''}

    <h2 style="font-size: 18px; color: #ffffff; margin-bottom: 16px;">Detailed Test Cases Outcomes</h2>
    ${testCasesHtml}
  </div>
</body>
</html>
    `;

    res.setHeader('Content-Type', 'text/html');
    res.setHeader('Content-Disposition', `attachment; filename="execution-report-${runId}.html"`);
    res.send(htmlContent);

  } catch (err: any) {
    console.error('Failed to generate downloadable report:', err);
    res.status(500).send('Failed to generate downloadable report');
  }
});

export default router;
