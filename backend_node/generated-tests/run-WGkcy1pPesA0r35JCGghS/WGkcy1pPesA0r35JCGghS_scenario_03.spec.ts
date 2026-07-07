import { test, expect } from '@playwright/test';

test.describe('Test form operation on Amazon homepage', () => {
  test('WGkcy1pPesA0r35JCGghS_scenario_03', async ({ page }) => {
    await page.locator('#twotabsearchinput').fill('laptop');
    await page.locator('[aria-label=\'Search\']').click();
  });
});
