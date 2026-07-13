import { Router } from 'express';
import { nanoid } from 'nanoid';
import db from '../db/postgres.js';
import { analyzeRequirements } from '../services/requirementAnalyzer.js';

const router = Router();

// POST /api/projects/:id/requirements
router.post('/projects/:id/requirements', async (req, res) => {
  const { raw_content, source_type = 'text' } = req.body;
  if (!raw_content) return res.status(400).json({ error: 'raw_content is required' });

  const id = nanoid();
  try {
    await db.prepare(`
      INSERT INTO project_requirements (id, project_id, source_type, raw_content, status)
      VALUES (?, ?, ?, ?, 'uploaded')
    `).run(id, req.params.id, source_type, raw_content);

    res.json({ id, status: 'uploaded' });
  } catch (err: any) {
    console.error('[API] Failed to save requirements:', err);
    res.status(500).json({ error: 'Failed to save requirements' });
  }
});

// GET /api/projects/:id/requirements
router.get('/projects/:id/requirements', async (req, res) => {
  try {
    const reqs = await db.prepare('SELECT * FROM project_requirements WHERE project_id = ? ORDER BY created_at DESC').all(req.params.id);
    res.json(reqs);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch requirements' });
  }
});

// POST /api/projects/:id/requirements/analyze
router.post('/projects/:id/requirements/analyze', async (req, res) => {
  try {
    // 1. Fetch all text requirements for this project to build a complete text body
    // In a full implementation we would merge PDFs etc, but here we just concat raw text.
    const reqs = await db.prepare('SELECT raw_content FROM project_requirements WHERE project_id = ?').all(req.params.id) as any[];
    if (reqs.length === 0) return res.status(400).json({ error: 'No requirements found to analyze' });

    const combinedText = reqs.map(r => r.raw_content).join('\n\n');

    // 2. Call OpenAI
    const analysis = await analyzeRequirements(combinedText);

    // 3. Save to requirement_analysis table
    const id = nanoid();
    await db.prepare(`
      INSERT INTO requirement_analysis (
        id, project_id, modules, features, actors, roles, permissions,
        business_rules, edge_cases, dependencies, integrations, validations, error_scenarios
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, req.params.id,
      JSON.stringify(analysis.modules || []),
      JSON.stringify(analysis.features || []),
      JSON.stringify(analysis.actors || []),
      JSON.stringify(analysis.roles || []),
      JSON.stringify(analysis.permissions || []),
      JSON.stringify(analysis.business_rules || []),
      JSON.stringify(analysis.edge_cases || []),
      JSON.stringify(analysis.dependencies || []),
      JSON.stringify(analysis.integrations || []),
      JSON.stringify(analysis.validations || []),
      JSON.stringify(analysis.error_scenarios || [])
    );

    res.json({ id, status: 'analyzed' });
  } catch (err: any) {
    console.error('[API] Analysis failed:', err);
    res.status(500).json({ error: 'Analysis failed' });
  }
});

// GET /api/projects/:id/requirements/analysis
router.get('/projects/:id/requirements/analysis', async (req, res) => {
  try {
    const analysis = await db.prepare('SELECT * FROM requirement_analysis WHERE project_id = ? ORDER BY generated_at DESC LIMIT 1').get(req.params.id) as any;
    if (!analysis) return res.status(404).json({ error: 'Analysis not found' });

    const safeParse = (val: any) => typeof val === 'string' ? JSON.parse(val) : (val || []);

    // Parse JSON fields
    const parsed = {
      id: analysis.id,
      generated_at: analysis.generated_at,
      modules: safeParse(analysis.modules),
      features: safeParse(analysis.features),
      actors: safeParse(analysis.actors),
      roles: safeParse(analysis.roles),
      permissions: safeParse(analysis.permissions),
      business_rules: safeParse(analysis.business_rules),
      edge_cases: safeParse(analysis.edge_cases),
      dependencies: safeParse(analysis.dependencies),
      integrations: safeParse(analysis.integrations),
      validations: safeParse(analysis.validations),
      error_scenarios: safeParse(analysis.error_scenarios)
    };

    res.json(parsed);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch analysis' });
  }
});

export default router;
