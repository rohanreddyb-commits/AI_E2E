import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { executeActionWithHealing } from '../../server/services/healing-engine/index.js';

async function checkPause(runId: string) {
  const lockPath = path.resolve('reports', 'run-' + runId, 'pause.lock');
  while (fs.existsSync(lockPath)) {
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  const delay = process.env.PW_STEP_DELAY ? Number(process.env.PW_STEP_DELAY) : 1000;
  if (delay > 0) {
    await new Promise(resolve => setTimeout(resolve, delay));
  }
}

test.describe('Self Healing Verification Flow', () => {
  test('self-healing-flow', async ({ page }) => {
    test.setTimeout(90000); // 90s timeout for self-healing tests
    const runId = process.env.PW_RUN_ID || 'local';
    console.log('Starting test execution flow_self-healing-flow');
    
    // Attach CDP screencast stream
    try {
      const client = await page.context().newCDPSession(page);
      await client.send('Page.startScreencast', { format: 'jpeg', quality: 40 });
      client.on('Page.screencastFrame', ({ data, sessionId }) => {
        console.log('SCREENCAST_FRAME:' + data);
        client.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
      });
    } catch (cdpErr) {
      console.error('Failed to start CDP screencast:', cdpErr);
    }

    try {
      // Step 0: Navigate to local sandbox page
      await checkPause(runId);
      console.log('running step flow_self-healing-flow step_step_0');
      await page.goto('http://localhost:9090');
      
              // Dismiss cookie/consent dialogs automatically
              try {
                await page.waitForTimeout(2000);
                const consentSelectors = [
                  'button:has-text("Accept")',
                  'button:has-text("Agree")',
                  'button:has-text("Accept all")',
                  'button:has-text("I agree")',
                  'button:has-text("Allow all")',
                  'button:has-text("Reject all")',
                  '[aria-label*="Accept"]',
                  '[aria-label*="Agree"]',
                  '#agree-button',
                  'button.yt-spec-button-shape-next--filled'
                ];
                for (const sel of consentSelectors) {
                  const btn = page.locator(sel);
                  if (await btn.count() > 0 && await btn.first().isVisible()) {
                    console.log('Dismissing consent screen using: ' + sel);
                    await btn.first().click();
                    await page.waitForTimeout(1000);
                    break;
                  }
                }
              } catch (_) {}
              
      console.log('passed step flow_self-healing-flow step_step_0');
      
      // Step 1: Click on the Click Me button
      await checkPause(runId);
      console.log('running step flow_self-healing-flow step_step_1');
      await executeActionWithHealing(page, { runId, stepId: 'step_1', actionType: 'click', originalSelector: '#target-btn', value: '', stepDescription: 'Click on the Click Me button', expectedOutcome: undefined });
      console.log('passed step flow_self-healing-flow step_step_1');
      
    } catch (err: any) {
      console.error('failed step flow_self-healing-flow');
      throw err;
    }
  });

  test('legacy-positional-signature', async ({ page }) => {
    test.setTimeout(90000); // 90s timeout for self-healing tests
    const runId = process.env.PW_RUN_ID || 'local';
    console.log('Starting legacy positional signature test case');
    await page.goto('http://localhost:9090');
    await executeActionWithHealing(page, 'step_1', 'click', '#target-btn', '', runId);
  });
});
