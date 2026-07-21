import { Router } from 'express';
import { nanoid } from 'nanoid';
import db from '../db/postgres.js';
import { executionManager } from '../services/executor.js';
import { generateCompletion } from '../utils/ai.js';
import { healLimiter, validateRequest, RunSchema, HealRequestSchema } from '../middleware/security.js';

const router = Router();

import { writeSpecFile, generateSpecCode } from '../services/specWriter.js';

// POST /api/projects/:id/runs
router.post('/projects/:id/runs', validateRequest(RunSchema), async (req, res) => {
  try {
    const runId = nanoid();
    const projectId = req.params.id;

    // Fetch approved workflows for this project, optionally filtered by testCaseIds list
    const { testCaseIds } = req.body;
    let query = `
      SELECT w.id as workflow_id, w.compiled_spec_path as code, w.blocks, tc.id as test_case_id, tc.title as name
      FROM workflows w
      JOIN test_cases tc ON w.test_case_id = tc.id
      JOIN test_plans tp ON tc.test_plan_id = tp.id
      WHERE tp.project_id = ? AND w.status = 'approved' AND w.compiled_spec_path IS NOT NULL
    `;
    const params: any[] = [projectId];

    if (testCaseIds && Array.isArray(testCaseIds)) {
      if (testCaseIds.length === 0) {
        return res.status(400).json({ error: 'No test cases selected for execution.' });
      }
      query += ` AND tc.id IN (${testCaseIds.map(() => '?').join(',')})`;
      params.push(...testCaseIds);
    }

    const approvedWorkflows = await db.prepare(query).all(params) as any[];

    if (!approvedWorkflows || approvedWorkflows.length === 0) {
      return res.status(400).json({ error: 'No approved workflows found for this project. Please approve at least one draft.' });
    }

    // Write specs
    for (const row of approvedWorkflows) {
      let code = row.code;
      if (code && !code.includes('executeActionWithHealing(page, {')) {
        console.log(`[Runs Controller] Stale spec detected for workflow ${row.workflow_id}. Regenerating spec code on the fly...`);
        try {
          const blocks = typeof row.blocks === 'string' ? JSON.parse(row.blocks) : (row.blocks || []);
          const mappedScenario = {
            id: row.test_case_id,
            name: row.name,
            steps: blocks.map((b: any) => ({
              action: b.block_type,
              target: b.target_selector || '',
              value: b.value,
              assertion: b.assertion,
              description: b.description || ''
            }))
          };
          code = await generateSpecCode(mappedScenario as any);
          await db.prepare('UPDATE workflows SET compiled_spec_path = ? WHERE id = ?').run(code, row.workflow_id);
          console.log(`[Runs Controller] Spec code successfully regenerated and updated in database for workflow ${row.workflow_id}`);
        } catch (regenErr: any) {
          console.error(`[Runs Controller] Failed to regenerate stale spec for workflow ${row.workflow_id}:`, regenErr.message);
        }
      }
      writeSpecFile(runId, { id: row.test_case_id, name: row.name } as any, code);
    }

    await db.prepare(`
      INSERT INTO runs (id, project_id, status, started_at)
      VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    `).run(runId, projectId, 'queued');

    // Insert run test cases
    let seq = 0;
    for (const row of approvedWorkflows) {
      const runTestCaseId = nanoid();
      await db.prepare(`
        INSERT INTO run_test_cases (id, run_id, test_case_id, workflow_id, sequence_order, status, started_at)
        VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `).run(runTestCaseId, runId, row.test_case_id, row.workflow_id, seq++, 'queued');
    }

    res.json({ id: runId, status: 'queued' });
  } catch (err: any) {
    console.error('Failed to create run:', err);
    res.status(500).json({ error: 'Failed to create run' });
  }
});

// GET /api/projects/:id/runs
router.get('/projects/:id/runs', async (req, res) => {
  try {
    const runs = await db.prepare('SELECT * FROM runs WHERE project_id = ? ORDER BY started_at DESC').all(req.params.id);
    res.json(runs || []);
  } catch (err: any) {
    console.error('Failed to fetch runs:', err);
    res.status(500).json({ error: 'Failed to fetch runs' });
  }
});

// POST /api/runs/:id/execute
router.post('/runs/:id/execute', async (req, res) => {
  const runId = req.params.id;
  try {
    const run = await db.prepare('SELECT * FROM runs WHERE id = ?').get(runId);
    if (!run) return res.status(404).json({ error: 'Run not found' });
    
    executionManager.startRun(runId, 0);

    res.json({ id: runId, status: 'running' });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to execute run' });
  }
});

// POST /api/runs/:id/pause
router.post('/runs/:id/pause', async (req, res) => {
  try {
    executionManager.pauseRun(req.params.id);
    res.json({ status: 'paused' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to pause run' });
  }
});

// POST /api/runs/:id/resume
router.post('/runs/:id/resume', async (req, res) => {
  try {
    executionManager.resumeRun(req.params.id);
    res.json({ status: 'running' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to resume run' });
  }
});

// POST /api/runs/:id/cancel
router.post('/runs/:id/cancel', async (req, res) => {
  try {
    executionManager.cancelRun(req.params.id);
    res.json({ status: 'cancelled' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to cancel run' });
  }
});

// GET /api/runs/:id
router.get('/runs/:id', async (req, res) => {
  try {
    const run = await db.prepare('SELECT * FROM runs WHERE id = ?').get(req.params.id);
    if (!run) return res.status(404).json({ error: 'Run not found' });
    res.json(run);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch run' });
  }
});

// POST /api/run/:runId/heal
router.post('/run/:runId/heal', healLimiter, validateRequest(HealRequestSchema), async (req, res) => {
  const { runId } = req.params;
  const {
    stepId,
    testCaseId,
    stepIndex,
    failedSelector,
    elements,
    url,
    actionType: bodyActionType,
    stepDescription: bodyStepDescription,
    stepValue: bodyStepValue,
    expectedOutcome,
    executionHistory,
    isReflectionTask,
    prompt
  } = req.body;

  try {
    if (isReflectionTask) {
      console.log(`[Self-Healing AI] Executing agent reflection task for run ${runId}...`);
      const aiContent = await generateCompletion(
        "You are the core reasoning layer of an autonomous self-healing testing agent.",
        prompt,
        true
      );
      const result = JSON.parse(aiContent);
      return res.json(result);
    }

    console.log(`[Self-Healing Request] Received failed selector: "${failedSelector}" for run ${runId}`);

    let actionType = bodyActionType || 'click';
    let stepDescription = bodyStepDescription || '';
    let stepValue = bodyStepValue || '';

    // Fetch step details from DB if not passed in request body
    if (!bodyActionType || !bodyStepDescription) {
      if (stepId) {
        // Verification test sandbox
        const step = await db.prepare('SELECT * FROM flow_steps WHERE id = ?').get(stepId) as any;
        if (step) {
          actionType = actionType || step.block_type || 'click';
          stepDescription = stepDescription || step.description || '';
          stepValue = stepValue || step.value || '';
        }
      } else if (testCaseId !== undefined && stepIndex !== undefined) {
        // Real runner execution
        const runTestCase = await db.prepare(`
          SELECT workflow_id FROM run_test_cases 
          WHERE run_id = ? AND test_case_id = ?
        `).get(runId, testCaseId) as any;

        if (runTestCase && runTestCase.workflow_id) {
          const workflow = await db.prepare('SELECT * FROM workflows WHERE id = ?').get(runTestCase.workflow_id) as any;
          if (workflow) {
            const blocks = typeof workflow.blocks === 'string' ? JSON.parse(workflow.blocks) : (workflow.blocks || []);
            const block = blocks[stepIndex];
            if (block) {
              actionType = actionType || block.block_type || 'click';
              stepDescription = stepDescription || block.description || '';
              stepValue = stepValue || block.value || '';
            }
          }
        }
      }
    }

    // Fetch project ID
    const run = await db.prepare('SELECT project_id FROM runs WHERE id = ?').get(runId) as any;
    const projectId = run?.project_id || null;

    // Tier 1: Check Database cache
    if (projectId && !req.body.skipCache) {
      const cached = await db.prepare(`
        SELECT healed_selector, explanation, confidence_score 
        FROM healed_selectors_history 
        WHERE project_id = ? AND original_selector = ? AND success_count > fail_count
        ORDER BY (success_count - fail_count) DESC, updated_at DESC
      `).get(projectId, failedSelector) as any;

      if (cached && cached.healed_selector && !cached.healed_selector.includes('headlineContainer') && !cached.healed_selector.includes('Shop the')) {
        console.log(`[Self-Healing Cache Hit] Resolved "${failedSelector}" to "${cached.healed_selector}" via history cache.`);
        return res.json({
          healedSelector: cached.healed_selector,
          confidenceScore: Number(cached.confidence_score || 0.9),
          explanation: cached.explanation || 'Resolved from historically verified heal cache.',
          healingMethod: 'cache'
        });
      }
    }

    // Tier 3: Call LLM (with enriched context)
    const systemPrompt = `You are an expert QA automation engine specialized in self-healing selectors.
Your job is to analyze a failed selector, the intended step description, the page URL context, prior execution history, and the list of interactive elements present on the page.
Identify the element that represents the target element the test was trying to interact with.

Return a JSON object with:
1. "healedSelector": containing the best Playwright semantic locator or CSS selector (prefer Playwright locators like getByRole, getByPlaceholder, getByLabel, getByText, getByTestId, getByTitle).
Format rules for healedSelector:
- Use "getByRole:role[name=\\"Name\\"]" for page.getByRole. E.g. "getByRole:button[name=\\"Submit\\"]"
- Use "getByPlaceholder:text" for page.getByPlaceholder. E.g. "getByPlaceholder:Email"
- Use "getByLabel:text" for page.getByLabel. E.g. "getByLabel:Password"
- Use "getByTestId:id" for page.getByTestId. E.g. "getByTestId:submit-btn"
- Use "getByText:text" for page.getByText. E.g. "getByText:Click Here"
- Use "getByTitle:title" for page.getByTitle. E.g. "getByTitle:Close"
- Use "css:selector" for css. E.g. "css:#submit"
2. "confidenceScore": a number between 0.0 and 1.0 indicating your confidence.
3. "explanation": a brief explanation of why the selector changed and why the new one was chosen.

Only output valid JSON matching this schema, without markdown formatting.`;

    const userMessage = `
Failed Selector: ${failedSelector}
Action Type: ${actionType}
Step Description: ${stepDescription}
Step Value (if typing): ${stepValue}
Current Page URL: ${url || ''}
Expected Outcome: ${expectedOutcome ? JSON.stringify(expectedOutcome) : 'None'}
Execution History: ${executionHistory ? JSON.stringify(executionHistory) : 'None'}

Current page elements:
${JSON.stringify(elements, null, 2)}
`;

    console.log(`[Self-Healing AI] Invoking model for healing...`);
    const aiContent = await generateCompletion(systemPrompt, userMessage, true);
    const result = JSON.parse(aiContent);
    const healedSelector = result.healedSelector || null;
    const confidenceScore = result.confidenceScore || 0.8;
    const explanation = result.explanation || '';

    if (healedSelector) {
      console.log(`[Self-Healing AI] Recommended selector: "${healedSelector}"`);
    } else {
      console.log(`[Self-Healing AI] No matching selector could be healed.`);
    }

    res.json({
      healedSelector,
      confidenceScore,
      explanation,
      healingMethod: 'llm'
    });
  } catch (err: any) {
    console.error('[Self-Healing Error]:', err);
    res.status(500).json({ error: 'Failed to heal selector' });
  }
});

// POST /api/run/:runId/heal/verify
router.post('/run/:runId/heal/verify', async (req, res) => {
  const { runId } = req.params;
  const {
    stepId,
    testCaseId,
    stepIndex,
    originalSelector,
    healedSelector,
    success,
    explanation,
    confidenceScore,
    url,
    healingMethod,
    fingerprintHash,
    intentTargetType,
    workflowIntent
  } = req.body;

  try {
    console.log(`[Self-Healing Verify] Received verification: success=${success} for selector "${healedSelector}" (Method: ${healingMethod})`);

    // Fetch project ID
    const run = await db.prepare('SELECT project_id FROM runs WHERE id = ?').get(runId) as any;
    const projectId = run?.project_id || null;

    if (success && healedSelector) {
      // 1. Update Database blocks/steps
      if (stepId) {
        // Verification test sandbox: Update flow_steps directly
        await db.prepare('UPDATE flow_steps SET target_selector = ? WHERE id = ?').run(healedSelector, stepId);
        console.log(`[Self-Healing DB] Updated flow_steps step ${stepId} target_selector to: ${healedSelector}`);
      } else if (testCaseId !== undefined && stepIndex !== undefined) {
        // Real runner execution: Update workflows JSON blocks
        const runTestCase = await db.prepare(`
          SELECT workflow_id FROM run_test_cases 
          WHERE run_id = ? AND test_case_id = ?
        `).get(runId, testCaseId) as any;

        if (runTestCase && runTestCase.workflow_id) {
          const workflow = await db.prepare('SELECT * FROM workflows WHERE id = ?').get(runTestCase.workflow_id) as any;
          if (workflow) {
            const blocks = typeof workflow.blocks === 'string' ? JSON.parse(workflow.blocks) : (workflow.blocks || []);
            if (blocks[stepIndex]) {
              blocks[stepIndex].target_selector = healedSelector;
              await db.prepare('UPDATE workflows SET blocks = ? WHERE id = ?').run(JSON.stringify(blocks), runTestCase.workflow_id);
              console.log(`[Self-Healing DB] Updated workflow blocks step index ${stepIndex} in workflow ${runTestCase.workflow_id} to: ${healedSelector}`);
            }
          }
        }
      }

      // 2. Cache in healed_selectors_history
      if (projectId) {
        const id = nanoid();
        const existing = await db.prepare(`
          SELECT id, success_count FROM healed_selectors_history 
          WHERE project_id = ? AND original_selector = ? AND healed_selector = ?
        `).get(projectId, originalSelector, healedSelector) as any;

        if (existing) {
          await db.prepare(`
            UPDATE healed_selectors_history
            SET success_count = success_count + 1, updated_at = CURRENT_TIMESTAMP,
                fingerprint_hash = COALESCE(?, fingerprint_hash),
                intent_target_type = COALESCE(?, intent_target_type),
                workflow_intent = COALESCE(?, workflow_intent)
            WHERE id = ?
          `).run(fingerprintHash || null, intentTargetType || null, workflowIntent || null, existing.id);
        } else {
          await db.prepare(`
            INSERT INTO healed_selectors_history (id, project_id, original_selector, healed_selector, page_url, step_description, action_type, confidence_score, explanation, success_count, fail_count, fingerprint_hash, intent_target_type, workflow_intent)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?, ?)
          `).run(id, projectId, originalSelector, healedSelector, url, explanation, healingMethod, confidenceScore, explanation, fingerprintHash || null, intentTargetType || null, workflowIntent || null);
        }
      }

      // 3. Append to test_case_reports.healed_selectors
      if (testCaseId !== undefined) {
        const runTestCase = await db.prepare(`
          SELECT id FROM run_test_cases 
          WHERE run_id = ? AND test_case_id = ?
        `).get(runId, testCaseId) as any;

        if (runTestCase) {
          const report = await db.prepare(`
            SELECT id, healed_selectors FROM test_case_reports 
            WHERE run_test_case_id = ?
          `).get(runTestCase.id) as any;

          let healedList = [];
          if (report) {
            healedList = typeof report.healed_selectors === 'string' 
              ? JSON.parse(report.healed_selectors) 
              : (report.healed_selectors || []);
          }

          healedList.push({
            stepIndex,
            originalSelector,
            healedSelector,
            confidenceScore,
            explanation,
            healingMethod,
            timestamp: new Date().toISOString()
          });

          if (report) {
            await db.prepare(`
              UPDATE test_case_reports 
              SET healed_selectors = ? 
              WHERE id = ?
            `).run(JSON.stringify(healedList), report.id);
          } else {
            const reportId = nanoid();
            await db.prepare(`
              INSERT INTO test_case_reports (id, run_test_case_id, healed_selectors)
              VALUES (?, ?, ?)
            `).run(reportId, runTestCase.id, JSON.stringify(healedList));
          }
        }
      }
    } else {
      // Record verification failure
      const invalidate = req.body.invalidate || false;
      if (projectId && healedSelector) {
        const existing = await db.prepare(`
          SELECT id, success_count FROM healed_selectors_history 
          WHERE project_id = ? AND original_selector = ? AND healed_selector = ?
        `).get(projectId, originalSelector, healedSelector) as any;

        if (existing) {
          if (invalidate) {
            await db.prepare(`
              UPDATE healed_selectors_history 
              SET fail_count = success_count, updated_at = CURRENT_TIMESTAMP 
              WHERE id = ?
            `).run(existing.id);
            console.log(`[Self-Healing Cache Invalidation] Forced invalidation of cached selector "${healedSelector}" for original selector "${originalSelector}"`);
          } else {
            await db.prepare(`
              UPDATE healed_selectors_history 
              SET fail_count = fail_count + 1, updated_at = CURRENT_TIMESTAMP 
              WHERE id = ?
            `).run(existing.id);
          }
        } else {
          const id = nanoid();
          const initialFailCount = 1;
          const initialSuccessCount = 0;
          await db.prepare(`
            INSERT INTO healed_selectors_history (id, project_id, original_selector, healed_selector, page_url, success_count, fail_count)
            VALUES (?, ?, ?, ?, ?, ?, ?)
          `).run(id, projectId, originalSelector, healedSelector, url, initialSuccessCount, initialFailCount);
        }
      }
    }

    res.json({ success: true });
  } catch (err: any) {
    console.error('[Self-Healing Verify Error]:', err);
    res.status(500).json({ error: 'Failed to verify healed selector' });
  }
});

export default router;
