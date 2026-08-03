import { Router } from 'express';
import { nanoid } from 'nanoid';
import db from '../db/sqlite.js';
import { computeRTM } from '../services/rtmEngine.js';
import { generateRtmExport } from '../services/reportExporter.js';

const router = Router();

// GET /api/projects/:id/rtm  — live-computed RTM
router.get('/projects/:id/rtm', async (req, res) => {
  try {
    const rtm = await computeRTM(req.params.id);
    res.json(rtm);
  } catch (err: any) {
    console.error('[API] Failed to compute RTM:', err);
    res.status(500).json({ error: 'Failed to compute RTM' });
  }
});

// POST /api/projects/:id/rtm/snapshot — persist a coverage snapshot for history/trend
router.post('/projects/:id/rtm/snapshot', async (req, res) => {
  try {
    const rtm = await computeRTM(req.params.id);
    const id = nanoid();
    await db.prepare(`
      INSERT INTO rtm_snapshots (
        id, project_id, requirement_coverage_pct, test_coverage_pct, execution_coverage_pct,
        total_requirements, covered_requirements, partially_covered_requirements,
        uncovered_requirements, failed_requirements, details_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, req.params.id, rtm.requirement_coverage_pct, rtm.test_coverage_pct, rtm.execution_coverage_pct,
      rtm.total_requirements, rtm.covered_requirements, rtm.partially_covered_requirements,
      rtm.uncovered_requirements, rtm.failed_requirements, JSON.stringify(rtm.requirements)
    );
    res.json({ id, ...rtm });
  } catch (err: any) {
    console.error('[API] Failed to snapshot RTM:', err);
    res.status(500).json({ error: 'Failed to snapshot RTM' });
  }
});

// GET /api/projects/:id/rtm/history
router.get('/projects/:id/rtm/history', async (req, res) => {
  try {
    const rows = await db.prepare(`
      SELECT id, project_id, requirement_coverage_pct, test_coverage_pct, execution_coverage_pct,
             total_requirements, covered_requirements, partially_covered_requirements,
             uncovered_requirements, failed_requirements, generated_at
      FROM rtm_snapshots WHERE project_id = ? ORDER BY generated_at DESC
    `).all(req.params.id);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch RTM history' });
  }
});

// GET /api/projects/:id/rtm/export?format=pdf|xlsx
router.get('/projects/:id/rtm/export', async (req, res) => {
  const format = (req.query.format as string) === 'pdf' ? 'pdf' : 'xlsx';
  try {
    const project = await db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id) as any;
    if (!project) return res.status(404).json({ error: 'Project not found' });

    const rtm = await computeRTM(req.params.id);
    const { buffer, filename, contentType } = await generateRtmExport(project, rtm, format);

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  } catch (err: any) {
    console.error('[API] Failed to export RTM:', err);
    res.status(500).json({ error: 'Failed to export RTM' });
  }
});

export default router;
