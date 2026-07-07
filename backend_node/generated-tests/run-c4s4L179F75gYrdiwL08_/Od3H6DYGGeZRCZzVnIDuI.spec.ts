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

test.describe('Test search suggestions availability', () => {
  test('Od3H6DYGGeZRCZzVnIDuI', async ({ page }) => {
    const runId = process.env.PW_RUN_ID || 'local';
    console.log('Starting test execution flow_Od3H6DYGGeZRCZzVnIDuI');
    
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
      // Step 0: Navigate to YouTube home page
      await checkPause(runId);
      console.log('running step flow_Od3H6DYGGeZRCZzVnIDuI step_83tZq9p9j2yrV9YT3HPwc');
      await page.goto('https://youtube.com');
      console.log('passed step flow_Od3H6DYGGeZRCZzVnIDuI step_83tZq9p9j2yrV9YT3HPwc');
      
      // Step 1: Wait for the page to load completely
      await checkPause(runId);
      console.log('running step flow_Od3H6DYGGeZRCZzVnIDuI step_vipen1mnA2ixa7fJRc1Ho');
      await page.waitForTimeout(5000);
      console.log('passed step flow_Od3H6DYGGeZRCZzVnIDuI step_vipen1mnA2ixa7fJRc1Ho');
      
      // Step 2: Type a search query in the search bar
      await checkPause(runId);
      console.log('running step flow_Od3H6DYGGeZRCZzVnIDuI step_VFQF_F4xVTZgFQn0XErH9');
      await executeActionWithHealing(page, 'VFQF_F4xVTZgFQn0XErH9', 'type', 'input[placeholder=\'Search\']', 'test', runId);
      console.log('passed step flow_Od3H6DYGGeZRCZzVnIDuI step_VFQF_F4xVTZgFQn0XErH9');
      
      // Step 3: Wait for any suggestions to appear or disappear
      await checkPause(runId);
      console.log('running step flow_Od3H6DYGGeZRCZzVnIDuI step_KBxLdusE8YSFpoRmRuZCD');
      await page.waitForTimeout(2000);
      console.log('passed step flow_Od3H6DYGGeZRCZzVnIDuI step_KBxLdusE8YSFpoRmRuZCD');
      
      // Step 4: Verify that no search suggestions are displayed
      await checkPause(runId);
      console.log('running step flow_Od3H6DYGGeZRCZzVnIDuI step_bc1TdRRuC5Sr6CDcL_gk_');
      await expect(page.locator('.yt-ui-ellipsis yt-formatted-string style-scope ytd-suggestion-renderer')).toHaveText('empty');
      console.log('passed step flow_Od3H6DYGGeZRCZzVnIDuI step_bc1TdRRuC5Sr6CDcL_gk_');
      
    } catch (err: any) {
      console.error('failed step flow_Od3H6DYGGeZRCZzVnIDuI');
      throw err;
    }
  });
});
