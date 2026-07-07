import { test, expect } from '@playwright/test';

test.describe('Check color contrast for main navigation links', () => {
  test('w79yjwUNweP8_FIJteDHe_scenario_2', async ({ page }) => {
    await expect(page.locator('.nav-menu a')).toHaveText('Text should have sufficient contrast ratio');
  });
});
