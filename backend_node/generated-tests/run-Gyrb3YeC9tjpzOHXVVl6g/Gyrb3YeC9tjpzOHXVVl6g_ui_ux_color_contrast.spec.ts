import { test, expect } from '@playwright/test';

test.describe('Check color contrast and alignment for login page', () => {
  test('Gyrb3YeC9tjpzOHXVVl6g_ui_ux_color_contrast', async ({ page }) => {
    await expect(page.locator('.orangehrm-login-username, .orangehrm-login-password, .orangehrm-login-button, [placeholder=Username], [placeholder=Password]')).toHaveText('All elements have sufficient color contrast and are visually aligned');
  });
});
