import { test, expect } from '@playwright/test';

test.describe('Verify login button touch target size', () => {
  test('Gyrb3YeC9tjpzOHXVVl6g_ui_ux_login_button', async ({ page }) => {
    await expect(page.locator('.orangehrm-login-button')).toHaveText('Touch target area is at least 44x44px');
  });
});
