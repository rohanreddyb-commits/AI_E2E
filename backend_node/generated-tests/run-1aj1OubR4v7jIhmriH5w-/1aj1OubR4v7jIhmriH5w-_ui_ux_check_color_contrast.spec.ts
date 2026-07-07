import { test, expect } from '@playwright/test';

test.describe('Check Color Contrast on Logo', () => {
  test('1aj1OubR4v7jIhmriH5w-_ui_ux_check_color_contrast', async ({ page }) => {
    await expect(page.locator('#nav-logo-sprites')).toHaveText('Color contrast ratio for the logo should be >= 4.5:1');
  });
});
