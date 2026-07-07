import { test, expect } from '@playwright/test';

test.describe('Verify color contrast for all text elements', () => {
  test('5dNH0pEmZGOU_UFMrQajR_scenario_2', async ({ page }) => {
    await expect(page.locator('body *:not([aria-hidden=\'true\'])')).toHaveText('Each element should have a contrast ratio greater than or equal to 4.5:1 with its parent');
  });
});
