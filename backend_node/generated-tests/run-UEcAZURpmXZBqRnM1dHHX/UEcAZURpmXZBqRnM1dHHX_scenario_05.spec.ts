import { test, expect } from '@playwright/test';

test.describe('Validate multi-page navigation from search results to a video detail page', () => {
  test('UEcAZURpmXZBqRnM1dHHX_scenario_05', async ({ page }) => {
    await page.locator('[role=\'link\'][aria-label=\'Search result link\']').click();
  });
});
