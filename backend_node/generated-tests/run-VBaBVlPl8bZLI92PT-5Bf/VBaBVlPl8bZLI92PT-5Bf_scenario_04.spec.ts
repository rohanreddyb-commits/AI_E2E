import { test, expect } from '@playwright/test';

test.describe('Dashboard Page Initialization', () => {
  test('VBaBVlPl8bZLI92PT-5Bf_scenario_04', async ({ page }) => {
    await page.goto('/web/index.php/dashboard/index');
    await expect(page.locator('[data-test=\'dashboard-title\']')).toHaveText('title is \'Dashboard\'');
  });
});
