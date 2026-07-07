import { test, expect } from '@playwright/test';

test.describe('Test login button functionality', () => {
  test('n25-1W0c6HxLa0nC1u8YO_scenario_004', async ({ page }) => {
    await page.locator('#loginBtn').click();
  });
});
