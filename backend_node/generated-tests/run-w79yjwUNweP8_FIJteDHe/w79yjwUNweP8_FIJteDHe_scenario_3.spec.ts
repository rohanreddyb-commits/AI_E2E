import { test, expect } from '@playwright/test';

test.describe('Verify product description for typos and grammar', () => {
  test('w79yjwUNweP8_FIJteDHe_scenario_3', async ({ page }) => {
    await expect(page.locator('#product-description-1')).toHaveText('Text should be free from typos and correct grammar');
  });
});
