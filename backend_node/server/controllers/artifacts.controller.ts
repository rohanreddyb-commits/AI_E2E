import { Router } from 'express';
import db from '../db/sqlite.js';

const router = Router();

// GET /api/runs/:id/artifacts?type=screenshot|video|trace&phase=step|assertion|failure|heal_event|final_state
router.get('/runs/:id/artifacts', async (req, res) => {
  try {
    const { type, phase } = req.query as { type?: string; phase?: string };
    const conditions = ['run_id = ?'];
    const params: any[] = [req.params.id];
    if (type) { conditions.push('artifact_type = ?'); params.push(type); }
    if (phase) { conditions.push('capture_phase = ?'); params.push(phase); }

    const rows = await db.prepare(`
      SELECT * FROM artifacts WHERE ${conditions.join(' AND ')} ORDER BY created_at ASC
    `).all(...params);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch artifacts' });
  }
});

// GET /api/test-cases/:id/artifacts  (across all runs of this test case)
router.get('/test-cases/:id/artifacts', async (req, res) => {
  try {
    const rows = await db.prepare(`
      SELECT * FROM artifacts WHERE test_case_id = ? ORDER BY created_at DESC
    `).all(req.params.id);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch artifacts' });
  }
});

// GET /api/run-test-cases/:id/artifacts
router.get('/run-test-cases/:id/artifacts', async (req, res) => {
  try {
    const rows = await db.prepare(`
      SELECT * FROM artifacts WHERE run_test_case_id = ? ORDER BY step_index ASC
    `).all(req.params.id);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch artifacts' });
  }
});

// GET /api/projects/:id/artifacts/summary  — counts by type/phase, for dashboards
router.get('/projects/:id/artifacts/summary', async (req, res) => {
  try {
    const rows = await db.prepare(`
      SELECT artifact_type, capture_phase, COUNT(*) as count
      FROM artifacts WHERE project_id = ?
      GROUP BY artifact_type, capture_phase
    `).all(req.params.id);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch artifact summary' });
  }
});

export default router;
