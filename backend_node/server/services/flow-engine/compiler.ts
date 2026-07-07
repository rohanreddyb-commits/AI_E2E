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
        break;
      case 'click':
        codeLines.push(`await executeActionWithHealing(page, '${step.id}', 'click', '${(step.target_selector || '').replace(/'/g, "\\'")}', '', runId);`);
        break;
      case 'type':
        codeLines.push(`await executeActionWithHealing(page, '${step.id}', 'type', '${(step.target_selector || '').replace(/'/g, "\\'")}', '${(step.value || '').replace(/'/g, "\\'")}', runId);`);
        break;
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

async function executeActionWithHealing(page: any, stepId: string, actionType: string, originalSelector: string, value: string, runId: string) {
  const getLocator = (sel: string) => {
    if (sel.startsWith('button') || sel.startsWith('input') || sel.startsWith('a[') || sel.startsWith('.') || sel.startsWith('#')) {
      return page.locator(sel);
    }
    return page.getByText(sel.replace(/['"]/g, ''));
  };

  try {
    const locator = getLocator(originalSelector);
    await locator.waitFor({ state: 'visible', timeout: 5000 });
    if (actionType === 'click') {
      await locator.click();
    } else if (actionType === 'type') {
      await locator.pressSequentially(value, { delay: 150 });
    }
  } catch (err) {
    console.log('[Self-Healing] Selector ' + originalSelector + ' failed. Scrape elements & attempt recovery...');
    
    let elements = [];
    try {
      elements = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('button, input, a, [role="button"], select')).map(el => ({
          tagName: el.tagName.toLowerCase(),
          id: el.id || '',
          className: el.className || '',
          text: el.textContent?.trim().slice(0, 50) || '',
          placeholder: (el as HTMLInputElement).placeholder || '',
          role: el.getAttribute('role') || ''
        }));
      });
    } catch (_) {}

    try {
      const response = await page.request.post('http://localhost:8000/api/run/' + runId + '/heal', {
        data: { stepId, failedSelector: originalSelector, elements }
      });
      const result = await response.json();

      if (result && result.healedSelector) {
        console.log('[Self-Healing] Successfully healed selector to: ' + result.healedSelector);
        const healedLocator = getLocator(result.healedSelector);
        if (actionType === 'click') {
          await healedLocator.click();
        } else if (actionType === 'type') {
          await healedLocator.pressSequentially(value, { delay: 150 });
        }
      } else {
        throw err;
      }
    } catch (healErr) {
      throw err;
    }
  }
}

test.describe('${flow.name.replace(/'/g, "\\'")}', () => {
  test('${flow.id}', async ({ page }) => {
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
