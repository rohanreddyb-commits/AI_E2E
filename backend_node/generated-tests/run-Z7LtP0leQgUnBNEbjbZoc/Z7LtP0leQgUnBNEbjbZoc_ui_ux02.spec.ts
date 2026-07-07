import { test, expect } from '@playwright/test';

test.describe('Color Contrast for Logo and Text', () => {
  test('Z7LtP0leQgUnBNEbjbZoc_ui_ux02', async ({ page }) => {
    await expect(page.locator('[role=\'logotype\'] and [class*=\'logo-text\']')).toHaveText('Color contrast ratio should be >= 4.5:1');
  });
});
