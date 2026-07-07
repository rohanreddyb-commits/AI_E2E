import { test, expect } from '@playwright/test';

test.describe('Inspect homepage texts for typos and grammar', () => {
  test('5dNH0pEmZGOU_UFMrQajR_scenario_3', async ({ page }) => {
    await expect(page.locator('.header-text, .footer-text, h1, p')).toHaveText('All texts should be free of spelling and grammatical errors');
  });
});
