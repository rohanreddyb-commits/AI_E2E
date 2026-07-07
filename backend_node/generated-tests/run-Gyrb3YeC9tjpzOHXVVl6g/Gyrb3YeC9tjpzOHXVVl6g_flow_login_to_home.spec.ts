import { test, expect } from '@playwright/test';

test.describe('Validate navigation from login to home page', () => {
  test('Gyrb3YeC9tjpzOHXVVl6g_flow_login_to_home', async ({ page }) => {
    await page.locator('.orangehrm-login-cta').click();
    await page.locator('[placeholder=Username]').fill('admin');
    await page.locator('[placeholder=Password]').fill('admin');
    await page.locator('.orangehrm-login-button').click();
  });
});
