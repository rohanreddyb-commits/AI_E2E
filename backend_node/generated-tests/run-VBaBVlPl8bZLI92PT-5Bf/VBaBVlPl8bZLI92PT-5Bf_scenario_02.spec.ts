import { test, expect } from '@playwright/test';

test.describe('Color Contrast and Alignment Check', () => {
  test('VBaBVlPl8bZLI92PT-5Bf_scenario_02', async ({ page }) => {
    await expect(page.locator('[data-test=\'menu-interface\']')).toHaveText('color contrast ratio is at least 4.5:1');
    await expect(page.locator('.oxd-layout-header')).toHaveText('elements are aligned properly');
  });
});
