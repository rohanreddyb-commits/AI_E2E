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
  test('_efMEVUU8JdJ2PdskCD0J', async ({ page }) => {
    const runId = process.env.PW_RUN_ID || 'local';
    console.log('Starting test execution flow__efMEVUU8JdJ2PdskCD0J');
    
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
      console.log('running step flow__efMEVUU8JdJ2PdskCD0J step_m3TADYkM7XjREtFS6YiOp');
      await page.goto('https://www.amazon.com');
      console.log('passed step flow__efMEVUU8JdJ2PdskCD0J step_m3TADYkM7XjREtFS6YiOp');
      
      // Step 1: Type Samsung Galaxy S24 in the search box
      await checkPause(runId);
      console.log('running step flow__efMEVUU8JdJ2PdskCD0J step_mWSfpXPn21U0n85h-Et3A');
      await page.locator('#twotabsearchinput').fill('Samsung Galaxy S24');
      console.log('passed step flow__efMEVUU8JdJ2PdskCD0J step_mWSfpXPn21U0n85h-Et3A');
      
      // Step 2: Click on the search icon to perform the search
      await checkPause(runId);
      console.log('running step flow__efMEVUU8JdJ2PdskCD0J step_wU6LJmSLATbagp4-mS5At');
      await page.locator('.nav-search-icon').click();
      console.log('passed step flow__efMEVUU8JdJ2PdskCD0J step_wU6LJmSLATbagp4-mS5At');
      
      // Step 3: Wait for search results to load
      await checkPause(runId);
      console.log('running step flow__efMEVUU8JdJ2PdskCD0J step_7d0QXUXRBsjEJ9yLsMGmo');
      await page.waitForTimeout(5000);
      console.log('passed step flow__efMEVUU8JdJ2PdskCD0J step_7d0QXUXRBsjEJ9yLsMGmo');
      
      // Step 4: Click on the first result of Samsung Galaxy S24
      await checkPause(runId);
      console.log('running step flow__efMEVUU8JdJ2PdskCD0J step_mnuMIplZFqnG9qkK62p6Q');
      await page.locator('.s-result-item h2 a.s-no-outline').click();
      console.log('passed step flow__efMEVUU8JdJ2PdskCD0J step_mnuMIplZFqnG9qkK62p6Q');
      
      // Step 5: Verify that the correct product page is loaded
      await checkPause(runId);
      console.log('running step flow__efMEVUU8JdJ2PdskCD0J step_poQWWPoK9TCfkibvs3woT');
      await expect(page.locator('#productTitle')).toHaveText('contains:Samsung Galaxy S24');
      console.log('passed step flow__efMEVUU8JdJ2PdskCD0J step_poQWWPoK9TCfkibvs3woT');
      
      // Step 6: Click on the 'Add to Cart' button for Samsung Galaxy S24
      await checkPause(runId);
      console.log('running step flow__efMEVUU8JdJ2PdskCD0J step_K0ju4_kkMkI1VkHMH4itm');
      await page.locator('.a-button-text.aok-align-center.add-to-cart-button').click();
      console.log('passed step flow__efMEVUU8JdJ2PdskCD0J step_K0ju4_kkMkI1VkHMH4itm');
      
    } catch (err: any) {
      console.error('failed step flow__efMEVUU8JdJ2PdskCD0J');
      throw err;
    }
  });
});
