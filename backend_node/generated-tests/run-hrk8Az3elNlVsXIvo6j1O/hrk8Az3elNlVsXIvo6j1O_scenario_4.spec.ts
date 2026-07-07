import { test, expect } from '@playwright/test';

test.describe('Validate that clicking on the \'Dashboard\' link triggers the correct page state transition', () => {
  test('hrk8Az3elNlVsXIvo6j1O_scenario_4', async ({ page }) => {
    await page.locator('[href*="/dashboard"]').click();
  });
});
