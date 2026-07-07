import { test, expect } from '@playwright/test';

test.describe('Inspect texts and labels for spelling errors on the dashboard page', () => {
  test('wWNEMGgUol10EhuYU4fkq_scenario_3', async ({ page }) => {
    await expect(page.locator('.oxd-text, .oxd-input-group label, [role=\'button\']')).toHaveText('All texts and labels should be free from typos and grammatical errors');
  });
});
