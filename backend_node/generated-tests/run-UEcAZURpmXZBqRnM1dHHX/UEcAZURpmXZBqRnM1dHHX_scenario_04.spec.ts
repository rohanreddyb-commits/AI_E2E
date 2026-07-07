import { test, expect } from '@playwright/test';

test.describe('Test button click to navigate to the video details page', () => {
  test('UEcAZURpmXZBqRnM1dHHX_scenario_04', async ({ page }) => {
    await page.locator('[role=\'link\'][aria-label=\'Video thumbnail\']').click();
  });
});
