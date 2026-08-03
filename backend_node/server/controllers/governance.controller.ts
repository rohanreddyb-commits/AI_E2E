import { Router } from 'express';
import { nanoid } from 'nanoid';
import db from '../db/sqlite.js';

const router = Router();

/**
 * Generated-code governance: requirements_catalog -> test_plans/test_cases ->
 * workflows -> compiled Playwright specs are the derived chain. Requirements are
 * the source of truth; this walks the chain to find what a requirement change
 * impacts, and (optionally) flags the impacted workflows for regeneration.
 */
async function findImpact(requirementId: string) {
  const testCases = await db.prepare(`
    SELECT tc.id, tc.title, tc.test_plan_id
    FROM test_case_requirements tcr
    JOIN test_cases tc ON tc.id = tcr.test_case_id
    WHERE tcr.requirement_id = ?
  `).all(requirementId) as any[];

  const testCaseIds = testCases.map(tc => tc.id);
  let workflows: any[] = [];
  if (testCaseIds.length > 0) {
    const placeholders = testCaseIds.map(() => '?').join(',');
    workflows = await db.prepare(`
      SELECT id, test_case_id, status, version, regeneration_needed, compiled_spec_path IS NOT NULL as has_compiled_spec
      FROM workflows WHERE test_case_id IN (${placeholders})
    `).all(...testCaseIds) as any[];
  }

  return { testCases, workflows };
}

// GET /api/projects/:id/requirements-catalog
router.get('/projects/:id/requirements-catalog', async (req, res) => {
  try {
    const rows = await db.prepare(
      'SELECT * FROM requirements_catalog WHERE project_id = ? ORDER BY req_key ASC'
    ).all(req.params.id);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch requirements catalog' });
  }
});

// GET /api/requirements-catalog/:reqId/impact  (dry run, no mutation)
router.get('/requirements-catalog/:reqId/impact', async (req, res) => {
  try {
    const requirement = await db.prepare('SELECT * FROM requirements_catalog WHERE id = ?').get(req.params.reqId) as any;
    if (!requirement) return res.status(404).json({ error: 'Requirement not found' });

    const impact = await findImpact(req.params.reqId);
    res.json({ requirement, ...impact });
  } catch (err: any) {
    console.error('[API] Failed to compute impact:', err);
    res.status(500).json({ error: 'Failed to compute impact' });
  }
});

// POST /api/requirements-catalog/:reqId/mark-changed
// Marks a requirement as superseded by a new version, and flags every approved
// workflow that traces back to it as needing regeneration — without touching any
// generated code directly. Regeneration itself happens via POST /workflows/:id/regenerate.
router.post('/requirements-catalog/:reqId/mark-changed', async (req, res) => {
  try {
    const requirement = await db.prepare('SELECT * FROM requirements_catalog WHERE id = ?').get(req.params.reqId) as any;
    if (!requirement) return res.status(404).json({ error: 'Requirement not found' });

    const { testCases, workflows } = await findImpact(req.params.reqId);

    const newId = nanoid();
    const result = await db.transaction(async () => {
      await db.prepare(`
        INSERT INTO requirements_catalog
          (id, project_id, requirement_analysis_id, req_key, req_type, title, description, module, priority, version, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')
      `).run(
        newId, requirement.project_id, requirement.requirement_analysis_id, requirement.req_key,
        requirement.req_type, req.body.title ?? requirement.title, req.body.description ?? requirement.description,
        requirement.module, requirement.priority, requirement.version + 1
      );

      await db.prepare(`
        UPDATE requirements_catalog SET status = 'superseded', superseded_by = ? WHERE id = ?
      `).run(newId, requirement.id);

      // Carry the requirement's test-case coverage forward to the new version so
      // the RTM doesn't show a false "uncovered requirement" the instant it's edited.
      for (const tc of testCases) {
        await db.prepare(`
          INSERT OR IGNORE INTO test_case_requirements (id, test_case_id, requirement_id, coverage_type)
          VALUES (?, ?, ?, 'primary')
        `).run(nanoid(), tc.id, newId);
      }

      const workflowIds = workflows.filter(w => w.status === 'approved').map(w => w.id);
      for (const wfId of workflowIds) {
        await db.prepare(`UPDATE workflows SET regeneration_needed = 1 WHERE id = ?`).run(wfId);
      }

      return { newRequirementId: newId, flaggedWorkflowIds: workflowIds };
    })();

    res.json({ success: true, previous_requirement_id: requirement.id, ...result, impacted_test_cases: testCases.length });
  } catch (err: any) {
    console.error('[API] Failed to mark requirement changed:', err);
    res.status(500).json({ error: 'Failed to mark requirement changed' });
  }
});

// GET /api/projects/:id/governance/stale-workflows
router.get('/projects/:id/governance/stale-workflows', async (req, res) => {
  try {
    const rows = await db.prepare(`
      SELECT w.id, w.test_case_id, w.version, w.regeneration_needed, w.compiled_at, tc.title as test_case_title
      FROM workflows w
      JOIN test_cases tc ON tc.id = w.test_case_id
      JOIN test_plans tp ON tp.id = tc.test_plan_id
      WHERE tp.project_id = ? AND w.regeneration_needed = 1
    `).all(req.params.id);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch stale workflows' });
  }
});

export default router;
