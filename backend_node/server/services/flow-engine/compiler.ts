import { TestFlow, FlowStep } from '../../models/types.js';

export function compileFlowToPlaywright(flow: TestFlow): string {
  const steps = flow.steps || [];
  const sortedSteps = [...steps].sort((a, b) => a.order_index - b.order_index);

  const codeLines: string[] = [];
  
  for (const step of sortedSteps) {
    codeLines.push(`// Step ${step.order_index}: ${step.description}`);
    codeLines.push(`await checkPause(runId);`);
    codeLines.push(`console.log('running step flow_${flow.id} step_${step.id}');`);
    
    let locator = `page.locator('${(step.target_selector || '').replace(/'/g, "\\'")}')`;
    
    // Parse selector elements or labels if target_selector doesn't look like standard CSS selector
    if (step.target_selector) {
      const target = step.target_selector;
      if (target.startsWith('button') || target.startsWith('input') || target.startsWith('a[') || target.startsWith('.')) {
        locator = `page.locator('${target.replace(/'/g, "\\'")}')`;
      } else if (target.startsWith('"') || target.startsWith("'") || /^[a-zA-Z0-9\s]+$/.test(target)) {
        const cleanVal = target.replace(/['"]/g, '');
        locator = `page.getByText('${cleanVal.replace(/'/g, "\\'")}')`;
      }
    }

    switch (step.block_type) {
      case 'navigate':
        codeLines.push(`await page.goto('${(step.value || '').replace(/'/g, "\\'")}');`);
        codeLines.push(`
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
        `);
        break;
      case 'click': {
        let expectedOutcomeStr = 'undefined';
        const currentIndex = sortedSteps.indexOf(step);
        for (let j = currentIndex + 1; j < sortedSteps.length; j++) {
          const nextStep = sortedSteps[j];
          if (nextStep && nextStep.block_type === 'verify') {
            expectedOutcomeStr = `{ type: 'element_visible', value: '${(nextStep.target_selector || '').replace(/'/g, "\\'")}' }`;
            break;
          }
          if (nextStep && (nextStep.block_type === 'click' || nextStep.block_type === 'type' || nextStep.block_type === 'navigate' || nextStep.block_type === 'wait' || nextStep.block_type === 'screenshot' || nextStep.block_type === 'javascript' || nextStep.block_type === 'custom_ai')) {
            break;
          }
        }
        codeLines.push(`await executeActionWithHealing(page, { runId, stepId: '${step.id}', actionType: 'click', originalSelector: '${(step.target_selector || '').replace(/'/g, "\\'")}', value: '', stepDescription: '${(step.description || '').replace(/'/g, "\\'")}', expectedOutcome: ${expectedOutcomeStr} });`);
        break;
      }
      case 'type': {
        let expectedOutcomeStr = 'undefined';
        const currentIndex = sortedSteps.indexOf(step);
        for (let j = currentIndex + 1; j < sortedSteps.length; j++) {
          const nextStep = sortedSteps[j];
          if (nextStep && nextStep.block_type === 'verify') {
            expectedOutcomeStr = `{ type: 'element_visible', value: '${(nextStep.target_selector || '').replace(/'/g, "\\'")}' }`;
            break;
          }
          if (nextStep && (nextStep.block_type === 'click' || nextStep.block_type === 'type' || nextStep.block_type === 'navigate' || nextStep.block_type === 'wait' || nextStep.block_type === 'screenshot' || nextStep.block_type === 'javascript' || nextStep.block_type === 'custom_ai')) {
            break;
          }
        }
        codeLines.push(`await executeActionWithHealing(page, { runId, stepId: '${step.id}', actionType: 'type', originalSelector: '${(step.target_selector || '').replace(/'/g, "\\'")}', value: '${(step.value || '').replace(/'/g, "\\'")}', stepDescription: '${(step.description || '').replace(/'/g, "\\'")}', expectedOutcome: ${expectedOutcomeStr} });`);
        break;
      }
      case 'verify':
        if (step.assertion === 'visible' || !step.assertion) {
          codeLines.push(`await expect(${locator}).toBeVisible();`);
        } else {
          codeLines.push(`await expect(${locator}).toHaveText('${step.assertion.replace(/'/g, "\\'")}');`);
        }
        break;
      case 'screenshot':
        codeLines.push(`await page.screenshot({ path: 'reports/run-' + runId + '/step_${step.order_index}.png' });`);
        break;
      case 'wait':
        const delay = parseInt(step.value || '1000', 10);
        codeLines.push(`await page.waitForTimeout(${delay});`);
        break;
      case 'javascript':
        codeLines.push(`await page.evaluate(() => { ${step.value} });`);
        break;
      case 'custom_ai':
        codeLines.push(`// AI Custom step: ${step.description}`);
        codeLines.push(`console.log('AI action run: ${step.description}');`);
        break;
      default:
        codeLines.push(`// Unhandled block type: ${step.block_type}`);
    }

    codeLines.push(`console.log('passed step flow_${flow.id} step_${step.id}');`);
    codeLines.push('');
  }

  const generatedCode = codeLines.join('\n');

  return `import { test, expect } from '@playwright/test';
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

test.describe('${flow.name.replace(/'/g, "\\'")}', () => {
  test('${flow.id}', async ({ page }) => {
    test.setTimeout(90000); // 90s timeout for self-healing tests
    const runId = process.env.PW_RUN_ID || 'local';
    console.log('Starting test execution flow_${flow.id}');
    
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
${generatedCode.split('\n').map(l => '      ' + l).join('\n')}
    } catch (err: any) {
      console.error('failed step flow_${flow.id}');
      throw err;
    }
  });
});
`;
}
