import { test, expect } from '@playwright/test';

test.describe('Validate session preservation across pages', () => {
  test('w79yjwUNweP8_FIJteDHe_scenario_6', async ({ page }) => {
    await page.goto('/products');
    await expect(page.locator('.product-list-item a')).toHaveText('User should see relevant products based on their session data');
  });
});
