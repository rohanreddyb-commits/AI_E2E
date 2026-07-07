import { test, expect } from '@playwright/test';

test.describe('Verify form operations for search functionality', () => {
  test('UEcAZURpmXZBqRnM1dHHX_scenario_06', async ({ page }) => {
    await page.locator('[role=\'search\'][aria-label=\'Search input\']').fill('test video');
    await page.locator('[role=\'button\'][aria-label=\'Search button\']').click();
  });
});
