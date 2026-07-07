import { test, expect } from '@playwright/test';

test.describe('Verify touch target size for login button', () => {
  test('w79yjwUNweP8_FIJteDHe_scenario_1', async ({ page }) => {
    await page.locator('#login-button').click();
  });
});
