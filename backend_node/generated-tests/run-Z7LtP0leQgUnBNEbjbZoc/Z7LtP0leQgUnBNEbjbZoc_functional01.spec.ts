import { test, expect } from '@playwright/test';

test.describe('Search Form Validation', () => {
  test('Z7LtP0leQgUnBNEbjbZoc_functional01', async ({ page }) => {
    await page.locator('[placeholder=\'Search products...\']').fill('test product');
    await page.locator('[id=\'small-searchterms\']').click();
  });
});
