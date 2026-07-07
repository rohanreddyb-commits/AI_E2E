import { test, expect } from '@playwright/test';

test.describe('Check for typos in the login form', () => {
  test('Gyrb3YeC9tjpzOHXVVl6g_content_check_login_form', async ({ page }) => {
    await expect(page.locator('[placeholder=Username], [placeholder=Password], .orangehrm-login-title, .orangehrm-login-cta')).toHaveText('No typos or grammatical errors found');
  });
});
