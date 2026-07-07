import { test, expect } from '@playwright/test';

test.describe('Test navigation from login page to home page', () => {
  test('n25-1W0c6HxLa0nC1u8YO_scenario_005', async ({ page }) => {
    await page.goto('#loginBtn');
  });
});
