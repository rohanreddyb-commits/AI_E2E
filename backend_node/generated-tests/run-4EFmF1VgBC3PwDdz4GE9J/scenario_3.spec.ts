import { test, expect } from '@playwright/test';

test.describe('Inspect page texts for typos and grammar', () => {
  test('scenario_3', async ({ page }) => {
    await expect(page.locator('.page-header, .main-content, .call-to-action')).toHaveText({
        exact: true,
        ignoreCase: true
    });
  });
});
