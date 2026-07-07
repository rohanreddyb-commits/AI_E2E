import { test, expect } from '@playwright/test';

test.describe('Validate the multi-page navigation from the dashboard page to other relevant pages', () => {
  test('hrk8Az3elNlVsXIvo6j1O_scenario_5', async ({ page }) => {
    await page.locator('[href*="/admin"]').click();
    await page.locator('[href*="/pim"]').click();
    await page.locator('[href*="/leave"]').click();
  });
});
