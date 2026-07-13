import { Router } from 'express';
import { nanoid } from 'nanoid';
import db from '../db/postgres.js';
import { generateVisualFlow } from '../services/flow-engine/flowGenerator.js';
import { generateSpecCode } from '../services/specWriter.js';
import { generateCompletion } from '../utils/ai.js';

const router = Router();

// GET /api/workflows/:id
router.get('/workflows/:id', async (req, res) => {
  try {
    const wf = await db.prepare('SELECT * FROM workflows WHERE id = ?').get(req.params.id) as any;
    if (!wf) return res.status(404).json({ error: 'Workflow not found' });
    wf.blocks = typeof wf.blocks === 'string' ? JSON.parse(wf.blocks) : (wf.blocks || []);
    res.json(wf);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch workflow' });
  }
});

// GET /api/test-cases/:id/workflow
router.get('/test-cases/:id/workflow', async (req, res) => {
  try {
    const wf = await db.prepare('SELECT * FROM workflows WHERE test_case_id = ? ORDER BY created_at DESC LIMIT 1').get(req.params.id) as any;
    if (!wf) return res.status(404).json({ error: 'Workflow not found' });
    wf.blocks = typeof wf.blocks === 'string' ? JSON.parse(wf.blocks) : (wf.blocks || []);
    res.json(wf);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch workflow' });
  }
});

// POST /api/test-cases/:id/workflow/generate
router.post('/test-cases/:id/workflow/generate', async (req, res) => {
  try {
    const testCase = await db.prepare('SELECT * FROM test_cases WHERE id = ?').get(req.params.id) as any;
    if (!testCase) return res.status(404).json({ error: 'Test case not found' });

    const plan = await db.prepare('SELECT * FROM test_plans WHERE id = ?').get(testCase.test_plan_id) as any;
    const project = await db.prepare('SELECT * FROM projects WHERE id = ?').get(plan.project_id) as any;
    const discoveryModel = typeof project.discovery_model_json === 'string' 
      ? JSON.parse(project.discovery_model_json) 
      : project.discovery_model_json;

    const wfData = await generateVisualFlow(testCase, project.application_url, discoveryModel);

    const wfId = nanoid();
    await db.prepare(`
      INSERT INTO workflows (id, test_case_id, blocks, status)
      VALUES (?, ?, ?, 'draft')
    `).run(wfId, testCase.id, JSON.stringify(wfData.steps || []));

    res.json({ id: wfId, blocks: wfData.steps || [] });
  } catch (err: any) {
    console.error('[API] Failed to generate workflow:', err);
    res.status(500).json({ error: 'Failed to generate workflow' });
  }
});

// PATCH /api/workflows/:id
router.patch('/workflows/:id', async (req, res) => {
  const { blocks } = req.body;
  try {
    await db.prepare(`
      UPDATE workflows SET blocks = ?, version = version + 1
      WHERE id = ?
    `).run(JSON.stringify(blocks), req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update workflow' });
  }
});

// POST /api/workflows/:id/approve
router.post('/workflows/:id/approve', async (req, res) => {
  try {
    const wf = await db.prepare('SELECT * FROM workflows WHERE id = ?').get(req.params.id) as any;
    if (!wf) return res.status(404).json({ error: 'Workflow not found' });
    
    const testCase = await db.prepare('SELECT * FROM test_cases WHERE id = ?').get(wf.test_case_id) as any;
    const blocks = typeof wf.blocks === 'string' ? JSON.parse(wf.blocks) : (wf.blocks || []);

    // Map blocks to the format expected by specWriter
    const mappedScenario = {
      id: testCase.id,
      name: testCase.title,
      steps: blocks.map((b: any) => ({
        action: b.block_type,
        target: b.target_selector || '',
        value: b.value,
        assertion: b.assertion,
        description: b.description || ''
      }))
    };

    const code = await generateSpecCode(mappedScenario as any);

    await db.prepare(`
      UPDATE workflows SET status = 'approved', compiled_spec_path = ?
      WHERE id = ?
    `).run(code, wf.id);

    res.json({ success: true, code });
  } catch (err) {
    console.error('[API] Failed to approve workflow:', err);
    res.status(500).json({ error: 'Failed to approve workflow' });
  }
});

// POST /api/workflows/:id/chat
router.post('/workflows/:id/chat', async (req, res) => {
  const { message } = req.body;
  const flowId = req.params.id;

  try {
    const wf = await db.prepare('SELECT * FROM workflows WHERE id = ?').get(flowId) as any;
    if (!wf) return res.status(404).json({ error: 'Workflow not found' });

    const testCase = await db.prepare('SELECT * FROM test_cases WHERE id = ?').get(wf.test_case_id) as any;
    const plan = await db.prepare('SELECT * FROM test_plans WHERE id = ?').get(testCase.test_plan_id) as any;
    const project = await db.prepare('SELECT * FROM projects WHERE id = ?').get(plan.project_id) as any;
    
    const safeParse = (val: any) => typeof val === 'string' ? JSON.parse(val || 'null') : val;
    const discoveryModel = safeParse(project.discovery_model_json);
    const currentBlocks = safeParse(wf.blocks) || [];

    const systemPrompt = `You are a QA E2E visual workflow copilot. Your task is to update or expand a visual E2E test workflow based on the user's message.
The workflow is a list of sequential steps (blocks).

Available block types:
- 'navigate': To load a web URL. 'target_selector' is null, 'value' is the URL.
- 'click': Click a button or link. Provide 'target_selector' (valid css or role).
- 'type': Type text in an input. Provide 'target_selector' and 'value' (text to type).
- 'verify': Verify an assertion. Provide 'target_selector' and 'assertion' (e.g. 'visible' or text content).
- 'screenshot': Capture screenshot. 'target_selector' is null, 'value' is optional title.
- 'wait': Pause execution. 'value' is duration in ms.
- 'custom_ai': Execute a complex semantic instruction (e.g. 'Choose a video thumbnail containing MrBeast').

Your response MUST be a valid JSON object matching the following structure:
{
  "explanation": "A friendly explanation of the changes you made to the workflow",
  "action": "modify_current" | "create_new_variant",
  "steps": [
    {
      "block_type": "navigate" | "click" | "type" | "verify" | "screenshot" | "wait" | "custom_ai",
      "description": "Clear step description",
      "target_selector": "CSS selector, ID, role or null",
      "value": "string value or null",
      "assertion": "string assertion or null"
    }
  ]
}

Ensure all steps are complete, correct, and represent the updated E2E test.
Keep the JSON strictly matching the schema, with no markdown tags.`;

    const userMessage = `
Application URL: ${project.application_url}
Test Case Title: ${testCase.title}
Test Case Description: ${testCase.description}

Interactive Elements Discovered:
${JSON.stringify(discoveryModel?.interactiveElements || {}, null, 2)}

Current workflow steps:
${JSON.stringify(currentBlocks, null, 2)}

User request:
"${message}"

Please apply the requested changes and output the updated workflow JSON.`;

    const completion = await generateCompletion(systemPrompt, userMessage, true);
    const result = JSON.parse(completion);

    if (result.action === 'modify_current' && result.steps) {
      await db.prepare('UPDATE workflows SET blocks = ? WHERE id = ?')
        .run(JSON.stringify(result.steps), flowId);
    }

    res.json({
      explanation: result.explanation,
      action: result.action,
      steps: result.steps || currentBlocks
    });

  } catch (err: any) {
    console.error('[Copilot API] Failed to interact:', err);
    res.status(500).json({ error: 'Failed to process copilot request: ' + err.message });
  }
});

export default router;
