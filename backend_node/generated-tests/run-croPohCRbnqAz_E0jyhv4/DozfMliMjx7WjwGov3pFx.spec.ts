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
  test('DozfMliMjx7WjwGov3pFx', async ({ page }) => {
    const runId = process.env.PW_RUN_ID || 'local';
    console.log('Starting test execution flow_DozfMliMjx7WjwGov3pFx');
    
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
      // Step 0: Load the YouTube home page
      await checkPause(runId);
      console.log('running step flow_DozfMliMjx7WjwGov3pFx step_NSIfIxtL4vS3Y_QwAXGCH');
      await page.goto('https://youtube.com');
      console.log('passed step flow_DozfMliMjx7WjwGov3pFx step_NSIfIxtL4vS3Y_QwAXGCH');
      
      // Step 1: Wait for the search bar to be loaded
      await checkPause(runId);
      console.log('running step flow_DozfMliMjx7WjwGov3pFx step_u7WUKJNKG8qwklWygqBHe');
      await page.waitForTimeout(5000);
      console.log('passed step flow_DozfMliMjx7WjwGov3pFx step_u7WUKJNKG8qwklWygqBHe');
      
      // Step 2: New interactive click node
      await checkPause(runId);
      console.log('running step flow_DozfMliMjx7WjwGov3pFx step_new_1783403957478');
      await executeActionWithHealing(page, 'new_1783403957478', 'click', '', '', runId);
      console.log('passed step flow_DozfMliMjx7WjwGov3pFx step_new_1783403957478');
      
      // Step 3: Type 'MrBeast' in the search box
      await checkPause(runId);
      console.log('running step flow_DozfMliMjx7WjwGov3pFx step_L-NOQ33FzDmKxaiaozIWl');
      await executeActionWithHealing(page, 'L-NOQ33FzDmKxaiaozIWl', 'type', '#search', '', runId);
      console.log('passed step flow_DozfMliMjx7WjwGov3pFx step_L-NOQ33FzDmKxaiaozIWl');
      
      // Step 4: Click the search button
      await checkPause(runId);
      console.log('running step flow_DozfMliMjx7WjwGov3pFx step_oTxdnDr2i3vFnJfGM0Qdd');
      await executeActionWithHealing(page, 'oTxdnDr2i3vFnJfGM0Qdd', 'click', '[aria-label*=\'Search\']', '', runId);
      console.log('passed step flow_DozfMliMjx7WjwGov3pFx step_oTxdnDr2i3vFnJfGM0Qdd');
      
      // Step 5: Wait for results to load
      await checkPause(runId);
      console.log('running step flow_DozfMliMjx7WjwGov3pFx step_VVKPkLqxjK4X7olTDJRrU');
      await page.waitForTimeout(5000);
      console.log('passed step flow_DozfMliMjx7WjwGov3pFx step_VVKPkLqxjK4X7olTDJRrU');
      
      // Step 6: Verify that the search results include content related to MrBeast
      await checkPause(runId);
      console.log('running step flow_DozfMliMjx7WjwGov3pFx step_1GD2ereMoBuvghQUBKx1a');
      await expect(page.locator('')).toBeVisible();
      console.log('passed step flow_DozfMliMjx7WjwGov3pFx step_1GD2ereMoBuvghQUBKx1a');
      
    } catch (err: any) {
      console.error('failed step flow_DozfMliMjx7WjwGov3pFx');
      throw err;
    }
  });
});
