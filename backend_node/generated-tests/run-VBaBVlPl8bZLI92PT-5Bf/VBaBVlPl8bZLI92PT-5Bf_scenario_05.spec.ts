import { test, expect } from '@playwright/test';

test.describe('Navigation to Employee List Page', () => {
  test('VBaBVlPl8bZLI92PT-5Bf_scenario_05', async ({ page }) => {
    await page.locator('[data-test=\'pim\']').click();
    await page.locator('[data-test=\'employee-list-link\']').click();
  });
});
