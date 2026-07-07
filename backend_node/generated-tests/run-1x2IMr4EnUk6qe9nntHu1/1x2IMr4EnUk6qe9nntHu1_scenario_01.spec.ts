import { test, expect } from '@playwright/test';

test.describe('Verify touch target size for search button', () => {
  test('1x2IMr4EnUk6qe9nntHu1_scenario_01', async ({ page }) => {
    await page.locator('#search-box').click();
  });
});
