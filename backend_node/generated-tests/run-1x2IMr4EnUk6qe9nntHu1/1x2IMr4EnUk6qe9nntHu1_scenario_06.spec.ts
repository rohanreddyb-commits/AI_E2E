import { test, expect } from '@playwright/test';

test.describe('Validate multi-page navigation through category menu', () => {
  test('1x2IMr4EnUk6qe9nntHu1_scenario_06', async ({ page }) => {
    await page.locator('.menu-item').click();
  });
});
