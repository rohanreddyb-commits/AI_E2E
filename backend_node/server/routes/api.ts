import { Router } from 'express';
import { nanoid } from 'nanoid';
import db from '../db/sqlite.js';
import { runDiscovery } from '../services/discovery.js';
import { generateSpecCode, writeSpecFile } from '../services/specWriter.js';
import { runGeneratedTests, activeProcesses } from '../services/executor.js';

const router = Router();

// POST /api/run
router.post('/run', async (req, res) => {
  const { url, auth, scope, additionalPrompt, slowMo } = req.body;

  if (!url) {
    return res.status(400).json({ error: 'url parameter is required' });
  }

  const runId = nanoid();
  const slowMoVal = typeof slowMo === 'number' ? slowMo : 0;
  const authConfig = auth || { mode: 'none' };

  console.log(`[API] Starting run ${runId} for ${url}...`);

  // Insert initial run record in database
  db.prepare(`
    INSERT INTO runs (id, url, scope, status, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(
    runId,
    url,
    scope ? scope.join(',') : 'ui_ux,content,functional,flow',
    'running',
    new Date().toISOString()
  );

  try {
    // Run Discovery synchronously (MCP navigation, snapshots, and Qwen test plan)
    const testPlan = await runDiscovery(runId, url, authConfig);

    // Save and compile generated scenarios
    for (const scenario of testPlan.scenarios) {
      const uniqueScenarioId = `${runId}_${scenario.id}`;
      const dbScenario = { ...scenario, id: uniqueScenarioId };

      db.prepare(`
        INSERT INTO scenarios (id, run_id, name, type, status, priority)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        dbScenario.id,
        runId,
        dbScenario.name,
        dbScenario.type,
        'pending',
        dbScenario.priority
      );

      // Generate Playwright spec code
      const specCode = await generateSpecCode(dbScenario);
      writeSpecFile(runId, dbScenario, specCode);
    }

    // Spawn Playwright execution in the background
    runGeneratedTests(runId, slowMoVal);

    // Return the response immediately
    res.json({
      runId,
      scenarios: testPlan.scenarios,
    });
  } catch (err: any) {
    console.error(`[API] Error during run ${runId} startup:`, err);
    db.prepare(`
      UPDATE runs
      SET status = 'failed', completed_at = ?
      WHERE id = ?
    `).run(new Date().toISOString(), runId);
    res.status(500).json({ error: err.message || 'Internal server error during discovery' });
  }
});

// GET /api/run/:id
router.get('/run/:id', (req, res) => {
  const run = db.prepare('SELECT * FROM runs WHERE id = ?').get(req.params.id) as any;
  if (!run) {
    return res.status(404).json({ error: 'Run not found' });
  }

  const scenarios = db.prepare('SELECT * FROM scenarios WHERE run_id = ?').all(req.params.id);
  res.json({
    ...run,
    summary_json: run.summary_json ? JSON.parse(run.summary_json) : null,
    scenarios,
  });
});

// POST /api/run/:id/stop
router.post('/run/:id/stop', (req, res) => {
  const { id } = req.params;
  const proc = activeProcesses.get(id);

  if (proc) {
    console.log(`[API] Stopping run ${id}...`);
    proc.kill('SIGTERM');
    activeProcesses.delete(id);
  }

  db.prepare(`
    UPDATE runs
    SET status = 'failed', completed_at = ?
    WHERE id = ?
  `).run(new Date().toISOString(), id);

  res.json({ success: true });
});

// GET /api/run/:id/bugs
router.get('/run/:id/bugs', (req, res) => {
  const bugs = db.prepare('SELECT * FROM bug_reports WHERE run_id = ?').all(req.params.id);
  res.json(bugs);
});

export default router;
