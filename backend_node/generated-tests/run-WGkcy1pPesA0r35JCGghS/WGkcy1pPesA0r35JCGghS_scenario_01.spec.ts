import { test, expect } from '@playwright/test';

test.describe('Verify touch targets on Amazon homepage', () => {
  test('WGkcy1pPesA0r35JCGghS_scenario_01', async ({ page }) => {
    await page.locator('[role=\'button\']').click();
    await page.locator('[aria-label=\'Search\'] button').click();
  });
});
