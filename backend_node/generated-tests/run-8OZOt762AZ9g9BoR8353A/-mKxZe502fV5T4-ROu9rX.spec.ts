import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

async function checkPause(runId: string) {
  const lockPath = path.resolve('reports', 'run-' + runId, 'pause.lock');
  while (fs.existsSync(lockPath)) {
    await new Promise(resolve => setTimeout(resolve, 500));
  }
}

test.describe('Search and Add Samsung Galaxy S24 to Shopping Cart', () => {
  test('-mKxZe502fV5T4-ROu9rX', async ({ page }) => {
    const runId = process.env.PW_RUN_ID || 'local';
    console.log('Starting test execution flow_-mKxZe502fV5T4-ROu9rX');
    try {
      // Step 0: Load Amazon homepage
      await checkPause(runId);
      console.log('running step flow_-mKxZe502fV5T4-ROu9rX step_yn036f5-DqGqZtPT5myyq');
      await page.goto('https://www.amazon.com');
      console.log('passed step flow_-mKxZe502fV5T4-ROu9rX step_yn036f5-DqGqZtPT5myyq');
      
      // Step 1: Type Samsung Galaxy S24 in search box
      await checkPause(runId);
      console.log('running step flow_-mKxZe502fV5T4-ROu9rX step_6pk1ghFMvdtT_eaX6-2lE');
      await page.locator('.nav-search-field').fill('');
      console.log('passed step flow_-mKxZe502fV5T4-ROu9rX step_6pk1ghFMvdtT_eaX6-2lE');
      
      // Step 2: Click search button
      await checkPause(runId);
      console.log('running step flow_-mKxZe502fV5T4-ROu9rX step_FknzuM8qlMTfHTcTV16v9');
      await page.locator('.nav-submit-input').click();
      console.log('passed step flow_-mKxZe502fV5T4-ROu9rX step_FknzuM8qlMTfHTcTV16v9');
      
      // Step 3: Wait for search results to load
      await checkPause(runId);
      console.log('running step flow_-mKxZe502fV5T4-ROu9rX step_ousm3Gn2eEnFjtPH-tdEw');
      await page.waitForTimeout(5000);
      console.log('passed step flow_-mKxZe502fV5T4-ROu9rX step_ousm3Gn2eEnFjtPH-tdEw');
      
      // Step 4: Click on the first product result (Samsung Galaxy S24)
      await checkPause(runId);
      console.log('running step flow_-mKxZe502fV5T4-ROu9rX step_iKiUhoyx2KX5hqu2OBFR-');
      await page.locator('.s-result-item .a-spacing-micro .a-link-normal.s-no-outline').click();
      console.log('passed step flow_-mKxZe502fV5T4-ROu9rX step_iKiUhoyx2KX5hqu2OBFR-');
      
      // Step 5: Wait for product page to load
      await checkPause(runId);
      console.log('running step flow_-mKxZe502fV5T4-ROu9rX step_ljpcyuGOHABVwR047MFA1');
      await page.waitForTimeout(3000);
      console.log('passed step flow_-mKxZe502fV5T4-ROu9rX step_ljpcyuGOHABVwR047MFA1');
      
      // Step 6: Click on 'Add to Cart' button
      await checkPause(runId);
      console.log('running step flow_-mKxZe502fV5T4-ROu9rX step_yr6YwGJFqBcWnanKpFO3v');
      await page.locator('#add-to-cart-button').click();
      console.log('passed step flow_-mKxZe502fV5T4-ROu9rX step_yr6YwGJFqBcWnanKpFO3v');
      
      // Step 7: Verify that the product is added to cart (check shopping cart icon)
      await checkPause(runId);
      console.log('running step flow_-mKxZe502fV5T4-ROu9rX step_W9VXBXbcCT2Nsxvpl-3Ro');
      await expect(page.locator('.nav-cart-count')).toBeVisible();
      console.log('passed step flow_-mKxZe502fV5T4-ROu9rX step_W9VXBXbcCT2Nsxvpl-3Ro');
      
    } catch (err: any) {
      console.error('failed step flow_-mKxZe502fV5T4-ROu9rX');
      throw err;
    }
  });
});
