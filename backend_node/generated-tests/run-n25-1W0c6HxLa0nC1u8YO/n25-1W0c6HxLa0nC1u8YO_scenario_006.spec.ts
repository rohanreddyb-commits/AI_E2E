import { test, expect } from '@playwright/test';

test.describe('Test empty username and password fields', () => {
  test('n25-1W0c6HxLa0nC1u8YO_scenario_006', async ({ page }) => {
    await page.locator('#username, #password').fill('');
    await page.locator('#loginBtn').click();
  });
});
