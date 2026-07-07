import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

async function checkPause(runId: string) {
  const lockPath = path.resolve('reports', 'run-' + runId, 'pause.lock');
  while (fs.existsSync(lockPath)) {
    await new Promise(resolve => setTimeout(resolve, 500));
  }
}

test.describe('Search for MrBeast videos on YouTube', () => {
  test('aw7dzfV9wtbh_DLp0KZt_', async ({ page }) => {
    const runId = process.env.PW_RUN_ID || 'local';
    console.log('Starting test execution flow_aw7dzfV9wtbh_DLp0KZt_');
    try {
      // Step 0: Load the YouTube homepage
      await checkPause(runId);
      console.log('running step flow_aw7dzfV9wtbh_DLp0KZt_ step_pF8Cc-r34QuX7zeOA5rqJ');
      await page.goto('https://www.youtube.com');
      console.log('passed step flow_aw7dzfV9wtbh_DLp0KZt_ step_pF8Cc-r34QuX7zeOA5rqJ');
      
      // Step 1: Click on the search icon
      await checkPause(runId);
      console.log('running step flow_aw7dzfV9wtbh_DLp0KZt_ step_-S4IwXZAtE6Hdczpeoa4b');
      await page.locator('.search-icon').click();
      console.log('passed step flow_aw7dzfV9wtbh_DLp0KZt_ step_-S4IwXZAtE6Hdczpeoa4b');
      
      // Step 2: Type 'MrBeast' into the search box
      await checkPause(runId);
      console.log('running step flow_aw7dzfV9wtbh_DLp0KZt_ step_km4BH85vyglNlBq7AZq-8');
      await page.locator('#search').fill('MrBeast');
      console.log('passed step flow_aw7dzfV9wtbh_DLp0KZt_ step_km4BH85vyglNlBq7AZq-8');
      
      // Step 3: Click on the first video result containing 'MrBeast'
      await checkPause(runId);
      console.log('running step flow_aw7dzfV9wtbh_DLp0KZt_ step_v8NTIbgg-5uCyj78Gp8wT');
      await page.locator('.yt-lockup-title a').click();
      console.log('passed step flow_aw7dzfV9wtbh_DLp0KZt_ step_v8NTIbgg-5uCyj78Gp8wT');
      
    } catch (err: any) {
      console.error('failed step flow_aw7dzfV9wtbh_DLp0KZt_');
      throw err;
    }
  });
});
