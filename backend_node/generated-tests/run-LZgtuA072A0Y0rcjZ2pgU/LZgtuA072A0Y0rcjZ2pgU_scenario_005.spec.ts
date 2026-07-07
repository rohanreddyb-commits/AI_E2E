import { test, expect } from '@playwright/test';

test.describe('Test multi-page navigation flow', () => {
  test('LZgtuA072A0Y0rcjZ2pgU_scenario_005', async ({ page }) => {
    await page.locator('.product-item').click();
    await page.goto('/products');
  });
});
