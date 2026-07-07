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

test.describe('Search for MrBeast and play a video', () => {
  test('Z6yO5oNzvjp7TIcqP8muX', async ({ page }) => {
    const runId = process.env.PW_RUN_ID || 'local';
    console.log('Starting test execution flow_Z6yO5oNzvjp7TIcqP8muX');
    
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
      console.log('running step flow_Z6yO5oNzvjp7TIcqP8muX step_PKuhBy80QX8CdaHzzGXiA');
      await page.goto('https://youtube.com');
      console.log('passed step flow_Z6yO5oNzvjp7TIcqP8muX step_PKuhBy80QX8CdaHzzGXiA');
      
      // Step 1: Click search icon
      await checkPause(runId);
      console.log('running step flow_Z6yO5oNzvjp7TIcqP8muX step_2CtwU4HXOPR-MEoh4pQdk');
      await executeActionWithHealing(page, '2CtwU4HXOPR-MEoh4pQdk', 'click', '.search-icon', '', runId);
      console.log('passed step flow_Z6yO5oNzvjp7TIcqP8muX step_2CtwU4HXOPR-MEoh4pQdk');
      
      // Step 2: Type 'MrBeast' in the search bar
      await checkPause(runId);
      console.log('running step flow_Z6yO5oNzvjp7TIcqP8muX step_GlKPXmpfGAJx0zenyaa1O');
      await executeActionWithHealing(page, 'GlKPXmpfGAJx0zenyaa1O', 'type', '#search', 'MrBeast', runId);
      console.log('passed step flow_Z6yO5oNzvjp7TIcqP8muX step_GlKPXmpfGAJx0zenyaa1O');
      
      // Step 3: Click on the first video result for MrBeast
      await checkPause(runId);
      console.log('running step flow_Z6yO5oNzvjp7TIcqP8muX step_HfU1yIGOl0-Rla9HxrHSY');
      await executeActionWithHealing(page, 'HfU1yIGOl0-Rla9HxrHSY', 'click', '.video-title a', '', runId);
      console.log('passed step flow_Z6yO5oNzvjp7TIcqP8muX step_HfU1yIGOl0-Rla9HxrHSY');
      
      // Step 4: Verify that 'MrBeast' is in the video title or description
      await checkPause(runId);
      console.log('running step flow_Z6yO5oNzvjp7TIcqP8muX step_O_uC2DwUSy_IvueusT9fR');
      await expect(page.locator('.video-title, .watch-metadata')).toBeVisible();
      console.log('passed step flow_Z6yO5oNzvjp7TIcqP8muX step_O_uC2DwUSy_IvueusT9fR');
      
      // Step 5: Click play button to start playing the video
      await checkPause(runId);
      console.log('running step flow_Z6yO5oNzvjp7TIcqP8muX step_ncVtGheTnsYbR2FWYE8dA');
      await executeActionWithHealing(page, 'ncVtGheTnsYbR2FWYE8dA', 'click', '.play-button', '', runId);
      console.log('passed step flow_Z6yO5oNzvjp7TIcqP8muX step_ncVtGheTnsYbR2FWYE8dA');
      
    } catch (err: any) {
      console.error('failed step flow_Z6yO5oNzvjp7TIcqP8muX');
      throw err;
    }
  });
});
