import { test, expect } from '@playwright/test';

test.describe('Validate form operations', () => {
  test('LZgtuA072A0Y0rcjZ2pgU_scenario_004', async ({ page }) => {
    await page.locator('#search-box').fill('sample product');
    await page.locator('.login-button').click();
  });
});
