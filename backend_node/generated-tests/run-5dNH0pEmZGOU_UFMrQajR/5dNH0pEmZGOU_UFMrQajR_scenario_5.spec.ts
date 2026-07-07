import { test, expect } from '@playwright/test';

test.describe('Test navigation from home to product detail page', () => {
  test('5dNH0pEmZGOU_UFMrQajR_scenario_5', async ({ page }) => {
    await page.goto('#products a:nth-child(1)');
    await page.locator('#products a:nth-child(1)').click();
  });
});
