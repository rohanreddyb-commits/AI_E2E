import { test, expect } from '@playwright/test';

test.describe('Validate form operations and error handling', () => {
  test('Gyrb3YeC9tjpzOHXVVl6g_functional_login_form', async ({ page }) => {
    await page.locator('[placeholder=Username]').fill('admin');
    await page.locator('[placeholder=Password]').fill('admin');
    await page.locator('.orangehrm-login-button').click();
    await page.locator('[placeholder=Username]').fill('');
    await page.locator('[placeholder=Password]').fill('admin');
    await page.locator('.orangehrm-login-button').click();
  });
});
