import { Router } from 'express';
import { nanoid } from 'nanoid';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import db from '../db/postgres.js';
import { runDiscovery } from '../services/discovery.js';
import { generateTestPlan } from '../services/planGenerator.js';
import { generateVisualFlow } from '../services/flow-engine/flowGenerator.js';
import { compileFlowToPlaywright } from '../services/flow-engine/compiler.js';
import { runGeneratedTests, activeProcesses } from '../services/executor.js';
import { broadcastLogToWebSocket } from '../ws/liveLog.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = Router();

// POST /api/projects - Create target project
router.post('/projects', async (req, res) => {
  const { name, url } = req.body;
  if (!name || !url) {
    return res.status(400).json({ error: 'name and url parameters are required' });
  }
  const id = nanoid();
  await db.prepare(`
    INSERT INTO projects (id, name, url)
    VALUES (?, ?, ?)
  `).run(id, name, url);
  res.json({ id, name, url });
});

// GET /api/projects - Get all projects
router.get('/projects', async (req, res) => {
  const projects = await db.prepare('SELECT * FROM projects ORDER BY created_at DESC').all();
  res.json(projects);
});

// POST /api/run/discover - Crawl homepage & create interactive understanding model
router.post('/run/discover', async (req, res) => {
  const { url, auth } = req.body;
  if (!url) {
    return res.status(400).json({ error: 'url parameter is required' });
  }

  const runId = nanoid();
  const authConfig = auth || { mode: 'none' };

  console.log(`[API] Initializing discovery for run ${runId} of ${url}...`);

  // Insert initial run record
  await db.prepare(`
    INSERT INTO runs (id, url, status, created_at)
    VALUES (?, ?, ?, ?)
  `).run(runId, url, 'discovering', new Date().toISOString());

  // Run discovery asynchronously to enable immediate UI socket logs
  runDiscovery(runId, url, authConfig)
    .then(async (discoveryResult) => {
      await db.prepare(`
        UPDATE runs
        SET status = 'pending_requirements', discovery_model_json = ?
        WHERE id = ?
      `).run(JSON.stringify(discoveryResult), runId);
      console.log(`[Discovery] Complete for run ${runId}`);
    })
    .catch(async (err) => {
      console.error(`[Discovery] Failed for run ${runId}:`, err);
      await db.prepare(`
        UPDATE runs
        SET status = 'failed', completed_at = ?
        WHERE id = ?
      `).run(new Date().toISOString(), runId);
    });

  res.json({ runId, status: 'discovering' });
});

// GET /api/run/:id/discover-status - Get crawler progress
router.get('/run/:id/discover-status', async (req, res) => {
  const run = await db.prepare('SELECT status, discovery_model_json FROM runs WHERE id = ?').get(req.params.id) as any;
  if (!run) {
    return res.status(404).json({ error: 'Run not found' });
  }

  res.json({
    status: run.status,
    discoveryModel: run.discovery_model_json ? JSON.parse(run.discovery_model_json) : null
  });
});

// POST /api/run/:id/plan - Prompt QA Plan Agent for Business Goals & Scenarios
router.post('/run/:id/plan', async (req, res) => {
  const { userPrompt } = req.body;
  const runId = req.params.id;

  const run = await db.prepare('SELECT url, discovery_model_json FROM runs WHERE id = ?').get(runId) as any;
  if (!run) {
    return res.status(404).json({ error: 'Run not found' });
  }

  const discoveryModel = run.discovery_model_json ? JSON.parse(run.discovery_model_json) : { interactiveElements: {} };

  try {
    await db.prepare("UPDATE runs SET status = 'planning' WHERE id = ?").run(runId);
    const plan = await generateTestPlan(run.url, discoveryModel, userPrompt || 'General Functional Smoke Test');

    const planId = nanoid();
    // Save plan
    await db.prepare(`
      INSERT INTO test_plans (id, run_id, feature_name, business_goal, test_objective, preconditions)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      planId,
      runId,
      plan.featureName,
      plan.businessGoal,
      plan.testObjective,
      JSON.stringify(plan.preconditions)
    );

    // Save plan scenarios as draft targets
    for (const scenario of plan.scenarios) {
      const scenarioId = `${runId}_${scenario.id}`;
      await db.prepare(`
        INSERT INTO scenarios (id, run_id, name, type, status, priority)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        scenarioId,
        runId,
        scenario.name,
        scenario.type,
        'pending',
        scenario.priority
      );
    }

    await db.prepare("UPDATE runs SET status = 'ready_for_review' WHERE id = ?").run(runId);
    res.json(plan);
  } catch (err: any) {
    console.error(`[API] Planning failed:`, err);
    await db.prepare("UPDATE runs SET status = 'failed' WHERE id = ?").run(runId);
    res.status(500).json({ error: 'Failed to generate test plan: ' + err.message });
  }
});

// POST /api/run/:id/flows/generate - Generate visual flows from plan scenarios
router.post('/run/:id/flows/generate', async (req, res) => {
  const runId = req.params.id;
  const { scenarioId } = req.body;

  const run = await db.prepare('SELECT url, discovery_model_json FROM runs WHERE id = ?').get(runId) as any;
  if (!run) {
    return res.status(404).json({ error: 'Run not found' });
  }

  const discoveryModel = run.discovery_model_json ? JSON.parse(run.discovery_model_json) : { interactiveElements: {} };

  // Fetch target scenario or all scenarios in this run
  let scenarios: any[] = [];
  if (scenarioId) {
    scenarios = await db.prepare('SELECT * FROM scenarios WHERE id = ?').all(scenarioId);
  } else {
    scenarios = await db.prepare('SELECT * FROM scenarios WHERE run_id = ?').all(runId);
    // Delete existing draft flows for this run to avoid duplicates on regeneration
    await db.prepare("DELETE FROM test_flows WHERE run_id = ? AND status = 'draft'").run(runId);
  }

  const generatedFlows: any[] = [];

  try {
    for (const sc of scenarios) {
      const flowData = await generateVisualFlow(sc, run.url, discoveryModel);
      
      const flowId = nanoid();
      await db.prepare(`
        INSERT INTO test_flows (id, run_id, name, description, status)
        VALUES (?, ?, ?, ?, 'draft')
      `).run(flowId, runId, flowData.flowName, flowData.description);

      // Populate steps
      for (let i = 0; i < flowData.steps.length; i++) {
        const step = flowData.steps[i];
        const stepId = nanoid();
        await db.prepare(`
          INSERT INTO flow_steps (id, flow_id, block_type, description, target_selector, value, assertion, order_index)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          stepId,
          flowId,
          step.block_type,
          step.description,
          step.target_selector || null,
          step.value || null,
          step.assertion || null,
          i
        );
      }

      const completeFlow = await db.prepare('SELECT * FROM test_flows WHERE id = ?').get(flowId) as any;
      const steps = await db.prepare('SELECT * FROM flow_steps WHERE flow_id = ? ORDER BY order_index ASC').all(flowId);
      generatedFlows.push({ ...completeFlow, steps });
    }

    res.json(generatedFlows);
  } catch (err: any) {
    console.error(`[API] Flow generation failed:`, err);
    res.status(500).json({ error: 'Failed to generate visual flows: ' + err.message });
  }
});

// GET /api/flows/:flowId - Retrieve a flow and steps
router.get('/flows/:flowId', async (req, res) => {
  const { flowId } = req.params;
  const flow = await db.prepare('SELECT * FROM test_flows WHERE id = ?').get(flowId) as any;
  if (!flow) {
    return res.status(404).json({ error: 'Flow not found' });
  }

  const steps = await db.prepare('SELECT * FROM flow_steps WHERE flow_id = ? ORDER BY order_index ASC').all(flowId);
  res.json({ ...flow, steps });
});

// PUT /api/flows/:flowId - Edit/reorder steps of a flow
router.put('/flows/:flowId', async (req, res) => {
  const { flowId } = req.params;
  const { name, description, steps } = req.body;

  await db.prepare('UPDATE test_flows SET name = ?, description = ? WHERE id = ?')
    .run(name || 'Visual Flow', description || '', flowId);

  if (Array.isArray(steps)) {
    // Delete current steps and replace with edited set
    await db.prepare('DELETE FROM flow_steps WHERE flow_id = ?').run(flowId);

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      const stepId = step.id || nanoid();
      await db.prepare(`
        INSERT INTO flow_steps (id, flow_id, block_type, description, target_selector, value, assertion, order_index)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        stepId,
        flowId,
        step.block_type,
        step.description,
        step.target_selector || null,
        step.value || null,
        step.assertion || null,
        i
      );
    }
  }

  res.json({ success: true });
});

import { z } from 'zod';
import { qwenJson } from '../llm/qwen.js';

const CopilotStepSchema = z.object({
  block_type: z.enum([
    'navigate', 'click', 'type', 'verify', 'login', 'screenshot',
    'upload_file', 'download_file', 'javascript', 'wait', 'api_call',
    'loop', 'condition', 'variable', 'extract_text', 'store_value',
    'compare', 'custom_ai'
  ]),
  description: z.string(),
  target_selector: z.string().nullable(),
  value: z.union([z.string(), z.number()]).transform(val => String(val)).nullable(),
  assertion: z.union([z.string(), z.number()]).transform(val => String(val)).nullable(),
});

const CopilotActionSchema = z.object({
  explanation: z.string(),
  action: z.enum(['modify_current', 'create_new_variant']),
  updatedSteps: z.array(CopilotStepSchema).nullable(),
  newFlow: z.object({
    name: z.string(),
    description: z.string(),
    steps: z.array(CopilotStepSchema)
  }).nullable()
});

// POST /api/flows/:flowId/chat - Copilot Assistant edits or spawns new flow cases
router.post('/flows/:flowId/chat', async (req, res) => {
  const { flowId } = req.params;
  const { message } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'message parameter is required' });
  }

  const flow = await db.prepare('SELECT * FROM test_flows WHERE id = ?').get(flowId) as any;
  if (!flow) {
    return res.status(404).json({ error: 'Flow not found' });
  }

  const currentSteps = await db.prepare('SELECT * FROM flow_steps WHERE flow_id = ? ORDER BY order_index ASC').all(flowId) as any[];

  const run = await db.prepare('SELECT url, discovery_model_json FROM runs WHERE id = ?').get(flow.run_id) as any;
  const discoveryModel = run?.discovery_model_json ? JSON.parse(run.discovery_model_json) : { interactiveElements: {} };
  const interactiveSummary = JSON.stringify(discoveryModel.interactiveElements || {}, null, 2);

  const systemPrompt = `You are an AI QA Copilot. You assist users in writing and modifying E2E test flows.
You can execute two actions based on the user request:
1. "modify_current": Modify/add/delete steps in the current flow. Provide the updated steps in "updatedSteps" array.
2. "create_new_variant": Generate a completely new test case (e.g. invalid credentials flow, mobile viewport flow). Keep the current flow unchanged, and provide the details for the new flow in the "newFlow" object.

Valid block types for steps: ['navigate', 'click', 'type', 'verify', 'login', 'screenshot', 'upload_file', 'download_file', 'javascript', 'wait', 'api_call', 'loop', 'condition', 'variable', 'extract_text', 'store_value', 'compare', 'custom_ai']

Return ONLY valid JSON matching this schema:
{
  "explanation": "Human explanation of what you did",
  "action": "modify_current" | "create_new_variant",
  "updatedSteps": [ ... list of steps ... ] or null,
  "newFlow": {
    "name": "New flow name",
    "description": "Short explanation",
    "steps": [ ... list of steps ... ]
  } or null
}
DO NOT include markdown backticks or explanations outside the JSON. Return raw JSON.`;

  const userMessage = `URL: ${run?.url || 'target'}
Current Flow name: ${flow.name}
Current Flow Steps:
${JSON.stringify(currentSteps.map(s => ({ block_type: s.block_type, description: s.description, target_selector: s.target_selector, value: s.value, assertion: s.assertion })), null, 2)}

Discovered elements available:
${interactiveSummary}

User request: "${message}"`;

  try {
    const copilotResult = await qwenJson(systemPrompt, userMessage, CopilotActionSchema);

    if (copilotResult.action === 'modify_current' && copilotResult.updatedSteps) {
      // Clear current steps and replace
      await db.prepare('DELETE FROM flow_steps WHERE flow_id = ?').run(flowId);
      for (let i = 0; i < copilotResult.updatedSteps.length; i++) {
        const step = copilotResult.updatedSteps[i];
        await db.prepare(`
          INSERT INTO flow_steps (id, flow_id, block_type, description, target_selector, value, assertion, order_index)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(nanoid(), flowId, step.block_type, step.description, step.target_selector, step.value, step.assertion, i);
      }
      const updated = await db.prepare('SELECT * FROM flow_steps WHERE flow_id = ? ORDER BY order_index ASC').all(flowId);
      res.json({
        explanation: copilotResult.explanation,
        action: 'modify_current',
        steps: updated
      });
    } else if (copilotResult.action === 'create_new_variant' && copilotResult.newFlow) {
      const newFlowId = nanoid();
      await db.prepare(`
        INSERT INTO test_flows (id, run_id, name, description, status)
        VALUES (?, ?, ?, ?, 'draft')
      `).run(newFlowId, flow.run_id, copilotResult.newFlow.name, copilotResult.newFlow.description);

      for (let i = 0; i < copilotResult.newFlow.steps.length; i++) {
        const step = copilotResult.newFlow.steps[i];
        await db.prepare(`
          INSERT INTO flow_steps (id, flow_id, block_type, description, target_selector, value, assertion, order_index)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(nanoid(), newFlowId, step.block_type, step.description, step.target_selector, step.value, step.assertion, i);
      }

      const createdFlow = await db.prepare('SELECT * FROM test_flows WHERE id = ?').get(newFlowId) as any;
      const createdSteps = await db.prepare('SELECT * FROM flow_steps WHERE flow_id = ? ORDER BY order_index ASC').all(newFlowId);

      // Re-fetch scenarios/flows list to send back
      res.json({
        explanation: copilotResult.explanation,
        action: 'create_new_variant',
        newFlow: { ...createdFlow, steps: createdSteps }
      });
    } else {
      res.json({ explanation: copilotResult.explanation, action: 'none' });
    }
  } catch (err: any) {
    console.error('[Copilot Router Error]:', err);
    res.status(500).json({ error: 'AI Copilot execution failed: ' + err.message });
  }
});

// POST /api/flows/:flowId/approve - Compile visual flow to Playwright spec code
router.post('/flows/:flowId/approve', async (req, res) => {
  const { flowId } = req.params;

  const flow = await db.prepare('SELECT * FROM test_flows WHERE id = ?').get(flowId) as any;
  if (!flow) {
    return res.status(404).json({ error: 'Flow not found' });
  }

  const steps = await db.prepare('SELECT * FROM flow_steps WHERE flow_id = ? ORDER BY order_index ASC').all(flowId) as any[];
  flow.steps = steps;

  // Compile
  const specCode = compileFlowToPlaywright(flow);

  // Save compiled spec code inside generated-tests/run-${runId}
  const testsDir = process.env.GENERATED_TESTS_DIR ?? './generated-tests';
  const runDir = path.resolve(testsDir, `run-${flow.run_id}`);
  if (!fs.existsSync(runDir)) {
    fs.mkdirSync(runDir, { recursive: true });
  }

  const filePath = path.join(runDir, `${flowId}.spec.ts`);
  fs.writeFileSync(filePath, specCode, 'utf8');

  await db.prepare('UPDATE test_flows SET status = ?, playwright_code = ? WHERE id = ?')
    .run('approved', specCode, flowId);

  res.json({ success: true, playwrightCode: specCode });
});

// POST /api/run/:id/execute - Run playwright executions of approved flows
router.post('/run/:id/execute', async (req, res) => {
  const { id } = req.params;
  const { slowMo } = req.body;
  const slowMoVal = typeof slowMo === 'number' ? slowMo : 1200;

  // Validate that approved tests exist first
  const testsDir = process.env.GENERATED_TESTS_DIR ?? './generated-tests';
  const runDir = path.resolve(testsDir, `run-${id}`);

  if (!fs.existsSync(runDir)) {
    return res.status(400).json({
      error: 'No test files found. Please approve flows first.'
    });
  }

  const specFiles = fs.readdirSync(runDir).filter(f => f.endsWith('.spec.ts'));
  if (specFiles.length === 0) {
    return res.status(400).json({
      error: 'No spec files found in the test directory. Please approve flows first.'
    });
  }

  console.log(`[API] Found ${specFiles.length} test files for run ${id}. Executing...`);
  await db.prepare("UPDATE runs SET status = 'running' WHERE id = ?").run(id);

  // Set local env context
  process.env.PW_RUN_ID = id;

  // Start Playwright execution
  runGeneratedTests(id, slowMoVal);

  res.json({ success: true, status: 'running', testCount: specFiles.length });
});

// POST /api/run/:id/heal - AI Self-Healing endpoint to correct broken selectors
router.post('/run/:id/heal', async (req, res) => {
  const { id } = req.params;
  const { stepId, failedSelector, elements } = req.body;

  if (!stepId || !failedSelector || !elements) {
    return res.status(400).json({ error: 'Missing stepId, failedSelector, or elements parameters' });
  }

  const step = await db.prepare('SELECT * FROM flow_steps WHERE id = ?').get(stepId) as any;
  if (!step) {
    return res.status(404).json({ error: 'Step not found' });
  }

  const systemPrompt = `You are an AI QA Automation Engineer. A test step failed because the selector "${failedSelector}" could not be found.
The goal of the step is: "${step.description}"
Action type is: "${step.block_type}"

The target page currently contains the following interactive elements:
${JSON.stringify(elements.slice(0, 100))}

Identify which element in the list matches the semantic intent of the step (e.g. if the goal is "Click 'Add to Cart' button", search for button elements containing "Add to Cart" or with id/class containing "add-to-cart").
Provide the most specific, reliable CSS selector for that element. If the element has a unique ID, return "#id". If it has unique class name, return ".class-name". Otherwise, return a standard valid CSS selector Playwright can resolve.

Return ONLY a raw JSON matching this schema:
{
  "healedSelector": "new-css-selector"
}
DO NOT include markdown backticks or explanations outside the JSON. Return raw JSON.`;

  const userMessage = `Current URL: ${step.value || 'target'}
Failed Selector: ${failedSelector}
Step Description: ${step.description}`;

  try {
    const HealingResultSchema = z.object({
      healedSelector: z.string(),
    });

    const healedResult = await qwenJson(systemPrompt, userMessage, HealingResultSchema);

    // Save healed selector permanently in database
    await db.prepare('UPDATE flow_steps SET target_selector = ? WHERE id = ?').run(healedResult.healedSelector, stepId);

    // Broadcast log notification to WebSocket room
    broadcastLogToWebSocket(id, `[Self-Healing] Automatically corrected step #${step.order_index + 1} selector from "${failedSelector}" to "${healedResult.healedSelector}"\n`);

    res.json({ healedSelector: healedResult.healedSelector });
  } catch (err: any) {
    console.error('[Self-Healing Error]:', err);
    res.status(500).json({ error: 'AI Self-Healing failed: ' + err.message });
  }
});

// GET /api/run/:id - Get run details (scenarios, project info, summary)
router.get('/run/:id', async (req, res) => {
  const run = await db.prepare('SELECT * FROM runs WHERE id = ?').get(req.params.id) as any;
  if (!run) {
    return res.status(404).json({ error: 'Run not found' });
  }

  const scenarios = await db.prepare('SELECT * FROM scenarios WHERE run_id = ?').all(req.params.id);
  const flows = await db.prepare('SELECT * FROM test_flows WHERE run_id = ?').all(req.params.id) as any[];

  // Attach steps to flows
  for (const flow of flows) {
    flow.steps = await db.prepare('SELECT * FROM flow_steps WHERE flow_id = ? ORDER BY order_index ASC').all(flow.id);
  }

  res.json({
    ...run,
    summary_json: run.summary_json ? JSON.parse(run.summary_json) : null,
    discovery_model_json: run.discovery_model_json ? JSON.parse(run.discovery_model_json) : null,
    scenarios,
    flows,
  });
});

// POST /api/run/:id/execution/control - Pause or Resume visual step execution
router.post('/run/:id/execution/control', (req, res) => {
  const { id } = req.params;
  const { action } = req.body; // 'pause' | 'resume'

  const reportsDir = process.env.REPORTS_DIR ?? './reports';
  const runReportsDir = path.resolve(reportsDir, `run-${id}`);

  if (!fs.existsSync(runReportsDir)) {
    fs.mkdirSync(runReportsDir, { recursive: true });
  }

  const lockPath = path.join(runReportsDir, 'pause.lock');

  if (action === 'pause') {
    fs.writeFileSync(lockPath, 'paused', 'utf8');
    console.log(`[API] Execution paused for run ${id}`);
    res.json({ success: true, status: 'paused' });
  } else if (action === 'resume') {
    if (fs.existsSync(lockPath)) {
      fs.unlinkSync(lockPath);
    }
    console.log(`[API] Execution resumed for run ${id}`);
    res.json({ success: true, status: 'running' });
  } else {
    res.status(400).json({ error: 'Invalid action parameter' });
  }
});

// POST /api/run/:id/stop - Stop active playwright run
router.post('/run/:id/stop', async (req, res) => {
  const { id } = req.params;
  const proc = activeProcesses.get(id);

  if (proc) {
    console.log(`[API] Stopping run ${id}...`);
    proc.kill('SIGTERM');
    activeProcesses.delete(id);
  }

  await db.prepare(`
    UPDATE runs
    SET status = 'failed', completed_at = ?
    WHERE id = ?
  `).run(new Date().toISOString(), id);

  res.json({ success: true });
});

// GET /api/run/:id/bugs - Retrieve bug diagnostics
router.get('/run/:id/bugs', async (req, res) => {
  const bugs = await db.prepare('SELECT * FROM bug_reports WHERE run_id = ?').all(req.params.id);
  res.json(bugs);
});

// POST /api/chat - Suggestion bot endpoint
router.post('/chat', (req, res) => {
  const { runId, message } = req.body;
  res.json({
    response: `Based on run diagnostics, I suggest adding a verify node checking that your target element is visible after navigation before triggering the action.`
  });
});

// GET /api/health - Health check endpoint
router.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

export default router;
