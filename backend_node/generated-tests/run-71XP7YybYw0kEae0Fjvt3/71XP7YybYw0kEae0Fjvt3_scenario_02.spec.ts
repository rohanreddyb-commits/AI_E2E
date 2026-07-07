import { test, expect } from '@playwright/test';

test.describe('Color Contrast for Subscribe Button', () => {
  test('71XP7YybYw0kEae0Fjvt3_scenario_02', async ({ page }) => {
    await expect(page.locator('.subscribe-button')).toHaveText('color contrast ratio is at least 4.5:1');
  });
});
