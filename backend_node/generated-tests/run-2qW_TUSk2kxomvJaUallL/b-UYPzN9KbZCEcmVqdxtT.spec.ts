import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

async function checkPause(runId: string) {
  const lockPath = path.resolve('reports', 'run-' + runId, 'pause.lock');
  while (fs.existsSync(lockPath)) {
    await new Promise(resolve => setTimeout(resolve, 500));
  }
}

test.describe('Search for a dress and add to cart', () => {
  test('b-UYPzN9KbZCEcmVqdxtT', async ({ page }) => {
    const runId = process.env.PW_RUN_ID || 'local';
    console.log('Starting test execution flow_b-UYPzN9KbZCEcmVqdxtT');
    try {
      // Step 0: Load Amazon homepage
      await checkPause(runId);
      console.log('running step flow_b-UYPzN9KbZCEcmVqdxtT step_Ii8Afcjjfli_Ns7dt9og_');
      await page.goto('https://www.amazon.in');
      console.log('passed step flow_b-UYPzN9KbZCEcmVqdxtT step_Ii8Afcjjfli_Ns7dt9og_');
      
      // Step 1: Type 'Dress' in the search bar
      await checkPause(runId);
      console.log('running step flow_b-UYPzN9KbZCEcmVqdxtT step_LHKC24gRbO9Uwt9Ea2COR');
      await page.locator('#twotabsearchinput').fill('Dress');
      console.log('passed step flow_b-UYPzN9KbZCEcmVqdxtT step_LHKC24gRbO9Uwt9Ea2COR');
      
      // Step 2: Click on the first search result
      await checkPause(runId);
      console.log('running step flow_b-UYPzN9KbZCEcmVqdxtT step_xiekHiOSeg77XwRzGUaq-');
      await page.locator('.s-result-item h2 a.s-no-style').click();
      console.log('passed step flow_b-UYPzN9KbZCEcmVqdxtT step_xiekHiOSeg77XwRzGUaq-');
      
      // Step 3: Click 'Add to Cart' button
      await checkPause(runId);
      console.log('running step flow_b-UYPzN9KbZCEcmVqdxtT step_2siNMxPuvbJd1ta-43JGV');
      await page.locator('#add-to-cart-button').click();
      console.log('passed step flow_b-UYPzN9KbZCEcmVqdxtT step_2siNMxPuvbJd1ta-43JGV');
      
      // Step 4: Capture the cart item added screen
      await checkPause(runId);
      console.log('running step flow_b-UYPzN9KbZCEcmVqdxtT step_YnIGwqL6BtknkJ5V4RezB');
      await page.screenshot({ path: 'reports/run-' + runId + '/step_4.png' });
      console.log('passed step flow_b-UYPzN9KbZCEcmVqdxtT step_YnIGwqL6BtknkJ5V4RezB');
      
    } catch (err: any) {
      console.error('failed step flow_b-UYPzN9KbZCEcmVqdxtT');
      throw err;
    }
  });
});
