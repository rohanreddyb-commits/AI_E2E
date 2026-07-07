import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

async function checkPause(runId: string) {
  const lockPath = path.resolve('reports', 'run-' + runId, 'pause.lock');
  while (fs.existsSync(lockPath)) {
    await new Promise(resolve => setTimeout(resolve, 500));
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

test.describe('Customer adds Samsung Galaxy S24 to Shopping Cart', () => {
  test('E5R0SY0TtJz9r84SMN_du', async ({ page }) => {
    const runId = process.env.PW_RUN_ID || 'local';
    console.log('Starting test execution flow_E5R0SY0TtJz9r84SMN_du');
    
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
      // Step 0: Load Amazon homepage
      await checkPause(runId);
      console.log('running step flow_E5R0SY0TtJz9r84SMN_du step_TFupFTnB1tfyvVQcBAxQY');
      await page.goto('https://www.amazon.in');
      console.log('passed step flow_E5R0SY0TtJz9r84SMN_du step_TFupFTnB1tfyvVQcBAxQY');
      
      // Step 1: Wait for page to load
      await checkPause(runId);
      console.log('running step flow_E5R0SY0TtJz9r84SMN_du step_FXYkQe292SOJdIPUFtrn1');
      await page.waitForTimeout(5000);
      console.log('passed step flow_E5R0SY0TtJz9r84SMN_du step_FXYkQe292SOJdIPUFtrn1');
      
      // Step 2: Search for Samsung Galaxy S24
      await checkPause(runId);
      console.log('running step flow_E5R0SY0TtJz9r84SMN_du step_3YnM4m1UrqSi5o92nTunm');
      await executeActionWithHealing(page, '3YnM4m1UrqSi5o92nTunm', 'type', '#twotabsearchinput', 'Samsung Galaxy S24', runId);
      console.log('passed step flow_E5R0SY0TtJz9r84SMN_du step_3YnM4m1UrqSi5o92nTunm');
      
      // Step 3: Click search button
      await checkPause(runId);
      console.log('running step flow_E5R0SY0TtJz9r84SMN_du step_AxjhLwPUuteHZ_imJha-N');
      await executeActionWithHealing(page, 'AxjhLwPUuteHZ_imJha-N', 'click', '.nav-search-submit-text', '', runId);
      console.log('passed step flow_E5R0SY0TtJz9r84SMN_du step_AxjhLwPUuteHZ_imJha-N');
      
      // Step 4: Wait for search results to load
      await checkPause(runId);
      console.log('running step flow_E5R0SY0TtJz9r84SMN_du step_NUxftkBkixnU4z8MJpUno');
      await page.waitForTimeout(5000);
      console.log('passed step flow_E5R0SY0TtJz9r84SMN_du step_NUxftkBkixnU4z8MJpUno');
      
      // Step 5: Click Samsung Galaxy S24 product
      await checkPause(runId);
      console.log('running step flow_E5R0SY0TtJz9r84SMN_du step_e2TV3KaqczdQg4Ie0vT0a');
      await executeActionWithHealing(page, 'e2TV3KaqczdQg4Ie0vT0a', 'click', '.a-section.a-spacing-none.s-latency-cf-section:nth-child(1) .a-link-normal.s-no-outline', '', runId);
      console.log('passed step flow_E5R0SY0TtJz9r84SMN_du step_e2TV3KaqczdQg4Ie0vT0a');
      
      // Step 6: Wait for product page to load
      await checkPause(runId);
      console.log('running step flow_E5R0SY0TtJz9r84SMN_du step_zr-gzUEsT9fciEwKpROnV');
      await page.waitForTimeout(5000);
      console.log('passed step flow_E5R0SY0TtJz9r84SMN_du step_zr-gzUEsT9fciEwKpROnV');
      
      // Step 7: Click Add to Cart button
      await checkPause(runId);
      console.log('running step flow_E5R0SY0TtJz9r84SMN_du step_803KvLH6PzYxZhK6Zy3xK');
      await executeActionWithHealing(page, '803KvLH6PzYxZhK6Zy3xK', 'click', '#add-to-cart-button', '', runId);
      console.log('passed step flow_E5R0SY0TtJz9r84SMN_du step_803KvLH6PzYxZhK6Zy3xK');
      
    } catch (err: any) {
      console.error('failed step flow_E5R0SY0TtJz9r84SMN_du');
      throw err;
    }
  });
});
