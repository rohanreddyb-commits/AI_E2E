import { test, expect } from '@playwright/test';

test.describe('Multi-Page Navigation Flow to Cart', () => {
  test('Z7LtP0leQgUnBNEbjbZoc_flow01', async ({ page }) => {
    await page.locator('[class=\'ico-cart\']').click();
  });
});
