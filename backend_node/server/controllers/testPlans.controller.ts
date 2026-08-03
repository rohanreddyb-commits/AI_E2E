import { Router } from 'express';
import { nanoid } from 'nanoid';
import db from '../db/sqlite.js';
import { generateTestPlan } from '../services/planGenerator.js';
import { generateVisualFlow } from '../services/flow-engine/flowGenerator.js';
import { getActiveRequirementsByKey } from '../services/requirementCatalog.js';

async function linkTestCaseRequirements(testCaseId: string, requirementKeys: string[] | undefined, byKey: Map<string, any>) {
  for (const key of requirementKeys || []) {
    const requirement = byKey.get(key);
    if (!requirement) continue; // never trust an LLM-cited key that doesn't resolve to a real row
    await db.prepare(`
      INSERT OR IGNORE INTO test_case_requirements (id, test_case_id, requirement_id, coverage_type)
      VALUES (?, ?, ?, 'primary')
    `).run(nanoid(), testCaseId, requirement.id);
  }
}

const router = Router();

// POST /api/projects/:id/test-plans/generate
router.post('/projects/:id/test-plans/generate', async (req, res) => {
  const { userPrompt } = req.body;
  
  try {
    const project = await db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id) as any;
    if (!project) return res.status(404).json({ error: 'Project not found' });
    
    const analysis = await db.prepare('SELECT * FROM requirement_analysis WHERE project_id = ? ORDER BY generated_at DESC LIMIT 1').get(req.params.id) as any;
    
    const safeParse = (val: any, defaultVal = '[]') => typeof val === 'string' ? JSON.parse(val || defaultVal) : (val || JSON.parse(defaultVal));

    // Parse fields
    const discoveryModel = typeof project.discovery_model_json === 'string' 
      ? (project.discovery_model_json ? JSON.parse(project.discovery_model_json) : null)
      : project.discovery_model_json;
      
    const parsedAnalysis = analysis ? {
      features: safeParse(analysis.features),
      business_rules: safeParse(analysis.business_rules),
      edge_cases: safeParse(analysis.edge_cases),
      error_scenarios: safeParse(analysis.error_scenarios)
    } : null;

    const requirementsByKey = await getActiveRequirementsByKey(req.params.id);
    const planData = await generateTestPlan(
      project.application_url, discoveryModel, parsedAnalysis, userPrompt || '',
      Array.from(requirementsByKey.keys())
    );

    // Save test plan
    const planId = nanoid();
    await db.prepare(`
      INSERT INTO test_plans (id, project_id, suite_type) VALUES (?, ?, ?)
    `).run(planId, req.params.id, planData.suite_type || 'Custom');

    // Save test cases
    const stmt = db.prepare(`
      INSERT INTO test_cases (id, test_plan_id, title, description, priority, status)
      VALUES (?, ?, ?, ?, ?, 'draft')
    `);

    const insertedCases: any[] = [];
    db.transaction(() => {
      for (const tc of planData.test_cases || []) {
        const tcId = nanoid();
        stmt.run(tcId, planId, tc.title, tc.description, tc.priority || 'medium');
        insertedCases.push({ id: tcId, title: tc.title, description: tc.description, covered_requirement_keys: tc.covered_requirement_keys });
      }
    })();

    // Traceability: link each generated test case to the requirements it claims to cover.
    await Promise.all(insertedCases.map(tc => linkTestCaseRequirements(tc.id, tc.covered_requirement_keys, requirementsByKey)));

    // Generate workflows in parallel
    await Promise.all(insertedCases.map(async (tc) => {
      try {
        const wfData = await generateVisualFlow(tc, project.application_url, discoveryModel);
        const wfId = nanoid();
        await db.prepare(`
          INSERT INTO workflows (id, test_case_id, blocks, status)
          VALUES (?, ?, ?, 'draft')
        `).run(wfId, tc.id, JSON.stringify(wfData.steps || []));
      } catch (err) {
        console.error(`[testPlans] Failed to generate visual flow for test case ${tc.id}:`, err);
      }
    }));

    res.json({ id: planId, suite_type: planData.suite_type });
  } catch (err: any) {
    console.error('[API] Failed to generate plan:', err);
    res.status(500).json({ error: 'Failed to generate test plan' });
  }
});

// GET /api/projects/:id/test-plans
router.get('/projects/:id/test-plans', async (req, res) => {
  try {
    const plans = await db.prepare('SELECT * FROM test_plans WHERE project_id = ? ORDER BY generated_at DESC').all(req.params.id) as any[];
    
    for (const plan of plans) {
      plan.test_cases = await db.prepare(`
        SELECT tc.*, w.status as workflow_status, w.id as workflow_id
        FROM test_cases tc
        LEFT JOIN workflows w ON tc.id = w.test_case_id
        WHERE tc.test_plan_id = ?
      `).all(plan.id);
    }
    
    res.json(plans);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch test plans' });
  }
});

// POST /api/projects/:id/test-plans/incremental
router.post('/projects/:id/test-plans/incremental', async (req, res) => {
  try {
    const project = await db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id) as any;
    if (!project) return res.status(404).json({ error: 'Project not found' });
    
    const analysis = await db.prepare('SELECT * FROM requirement_analysis WHERE project_id = ? ORDER BY generated_at DESC LIMIT 1').get(req.params.id) as any;
    
    const safeParse = (val: any, defaultVal = '[]') => typeof val === 'string' ? JSON.parse(val || defaultVal) : (val || JSON.parse(defaultVal));

    // Parse fields
    const discoveryModel = typeof project.discovery_model_json === 'string'
      ? (project.discovery_model_json ? JSON.parse(project.discovery_model_json) : null)
      : project.discovery_model_json;

    const parsedAnalysis = analysis ? {
      features: safeParse(analysis.features),
      business_rules: safeParse(analysis.business_rules),
      edge_cases: safeParse(analysis.edge_cases),
      error_scenarios: safeParse(analysis.error_scenarios)
    } : null;

    let diffContext = '';
    if (discoveryModel && discoveryModel._diff) {
      diffContext = `Note: The application has changed recently. We saw ${discoveryModel._diff.newElements} new elements, ${discoveryModel._diff.changedElements} changed elements. Please focus specifically on these diffs and generate an INCREMENTAL suite to test the newly introduced areas.`;
    }

    const requirementsByKey = await getActiveRequirementsByKey(req.params.id);
    const planData = await generateTestPlan(
      project.application_url,
      discoveryModel,
      parsedAnalysis,
      `INCREMENTAL RUN. ${diffContext}`,
      Array.from(requirementsByKey.keys())
    );

    // Save test plan
    const planId = nanoid();
    await db.prepare(`
      INSERT INTO test_plans (id, project_id, suite_type) VALUES (?, ?, ?)
    `).run(planId, req.params.id, 'Incremental (Regression)');

    // Save test cases
    const stmt = db.prepare(`
      INSERT INTO test_cases (id, test_plan_id, title, description, priority, status)
      VALUES (?, ?, ?, ?, ?, 'draft')
    `);

    const insertedCases: any[] = [];
    db.transaction(() => {
      for (const tc of planData.test_cases || []) {
        const tcId = nanoid();
        stmt.run(tcId, planId, tc.title, tc.description, tc.priority || 'high');
        insertedCases.push({ id: tcId, title: tc.title, description: tc.description, covered_requirement_keys: tc.covered_requirement_keys });
      }
    })();

    // Traceability: link each generated test case to the requirements it claims to cover.
    await Promise.all(insertedCases.map(tc => linkTestCaseRequirements(tc.id, tc.covered_requirement_keys, requirementsByKey)));

    // Generate workflows in parallel
    await Promise.all(insertedCases.map(async (tc) => {
      try {
        const wfData = await generateVisualFlow(tc, project.application_url, discoveryModel);
        const wfId = nanoid();
        await db.prepare(`
          INSERT INTO workflows (id, test_case_id, blocks, status)
          VALUES (?, ?, ?, 'draft')
        `).run(wfId, tc.id, JSON.stringify(wfData.steps || []));
      } catch (err) {
        console.error(`[testPlans] Failed to generate visual flow for incremental case ${tc.id}:`, err);
      }
    }));

    res.json({ id: planId, suite_type: 'Incremental (Regression)' });
  } catch (err: any) {
    console.error('[API] Failed to generate incremental plan:', err);
    res.status(500).json({ error: 'Failed to generate incremental test plan' });
  }
});

// GET /api/test-cases/:id
router.get('/test-cases/:id', async (req, res) => {
  try {
    const testCase = await db.prepare('SELECT * FROM test_cases WHERE id = ?').get(req.params.id);
    if (!testCase) return res.status(404).json({ error: 'Test case not found' });
    res.json(testCase);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch test case' });
  }
});

export default router;
