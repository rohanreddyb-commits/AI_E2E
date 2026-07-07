import { test, expect } from '@playwright/test';

test.describe('Navigation to Dashboard Page', () => {
  test('_zh09icsxilgGxmo6Rxqo_scenario_5', async ({ page }) => {
    await page.locator('//a[@href=\'/dashboard\']').click();
  });
});
