import { test, expect } from '@playwright/test';

test.describe('Text and Label Inspection', () => {
  test('VBaBVlPl8bZLI92PT-5Bf_scenario_03', async ({ page }) => {
    await expect(page.locator('[data-test=\'dashboard-title\']')).toHaveText('text is spelled correctly and grammatically accurate');
    await expect(page.locator('.oxd-topbar-header-title')).toHaveText('all texts are free of typos');
  });
});
