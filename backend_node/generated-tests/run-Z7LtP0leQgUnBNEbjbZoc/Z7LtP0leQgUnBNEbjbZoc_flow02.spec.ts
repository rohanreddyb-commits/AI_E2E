import { test, expect } from '@playwright/test';

test.describe('Multi-Page Navigation Flow to Account Dashboard', () => {
  test('Z7LtP0leQgUnBNEbjbZoc_flow02', async ({ page }) => {
    await page.locator('[aria-label=\'My account\']').click();
  });
});
