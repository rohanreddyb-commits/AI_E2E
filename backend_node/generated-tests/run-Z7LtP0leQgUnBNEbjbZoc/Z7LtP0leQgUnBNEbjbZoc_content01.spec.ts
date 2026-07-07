import { test, expect } from '@playwright/test';

test.describe('Spelling Errors in Header', () => {
  test('Z7LtP0leQgUnBNEbjbZoc_content01', async ({ page }) => {
    await expect(page.locator('[id=\'header-logo-link\']')).toHaveText('Header text should be \'Demo Webshop\', not \'Demowebshop\'');
  });
});
