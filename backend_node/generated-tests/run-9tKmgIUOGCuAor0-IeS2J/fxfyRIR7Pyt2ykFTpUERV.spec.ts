import { test, expect } from '@playwright/test';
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
      await locator.fill(value);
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
          await healedLocator.fill(value);
        }
      } else {
        throw err;
      }
    } catch (healErr) {
      throw err;
    }
  }
}

test.describe('Search for MrBeast on YouTube', () => {
  test('fxfyRIR7Pyt2ykFTpUERV', async ({ page }) => {
    const runId = process.env.PW_RUN_ID || 'local';
    console.log('Starting test execution flow_fxfyRIR7Pyt2ykFTpUERV');
    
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
      // Step 0: Load YouTube home page
      await checkPause(runId);
      console.log('running step flow_fxfyRIR7Pyt2ykFTpUERV step__ytdxqi5Z7IqHbJOrXYLL');
      await page.goto('https://youtube.com');
      console.log('passed step flow_fxfyRIR7Pyt2ykFTpUERV step__ytdxqi5Z7IqHbJOrXYLL');
      
      // Step 1: Click on the search box
      await checkPause(runId);
      console.log('running step flow_fxfyRIR7Pyt2ykFTpUERV step_8LrMbnAYlrMLVKp-Ffckv');
      await executeActionWithHealing(page, '8LrMbnAYlrMLVKp-Ffckv', 'click', '.search-box input', '', runId);
      console.log('passed step flow_fxfyRIR7Pyt2ykFTpUERV step_8LrMbnAYlrMLVKp-Ffckv');
      
      // Step 2: Type 'MrBeast' in the search box
      await checkPause(runId);
      console.log('running step flow_fxfyRIR7Pyt2ykFTpUERV step_7qQ55n13O9sUX7yw-iaEV');
      await executeActionWithHealing(page, '7qQ55n13O9sUX7yw-iaEV', 'type', '.search-box input', 'MrBeast', runId);
      console.log('passed step flow_fxfyRIR7Pyt2ykFTpUERV step_7qQ55n13O9sUX7yw-iaEV');
      
      // Step 3: Click on the search button
      await checkPause(runId);
      console.log('running step flow_fxfyRIR7Pyt2ykFTpUERV step_VEf5O4C1ePH1YICa360ww');
      await executeActionWithHealing(page, 'VEf5O4C1ePH1YICa360ww', 'click', '.search-box .style-scope ytd-searchbox button', '', runId);
      console.log('passed step flow_fxfyRIR7Pyt2ykFTpUERV step_VEf5O4C1ePH1YICa360ww');
      
    } catch (err: any) {
      console.error('failed step flow_fxfyRIR7Pyt2ykFTpUERV');
      throw err;
    }
  });
});
