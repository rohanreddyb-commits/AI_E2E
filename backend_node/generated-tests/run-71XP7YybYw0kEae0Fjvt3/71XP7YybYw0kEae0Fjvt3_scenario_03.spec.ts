import { test, expect } from '@playwright/test';

test.describe('Check for Typos in \'Subscribe\' Text', () => {
  test('71XP7YybYw0kEae0Fjvt3_scenario_03', async ({ page }) => {
    await expect(page.locator('.subscribe-button::text')).toHaveText('text is correct and error-free');
  });
});
