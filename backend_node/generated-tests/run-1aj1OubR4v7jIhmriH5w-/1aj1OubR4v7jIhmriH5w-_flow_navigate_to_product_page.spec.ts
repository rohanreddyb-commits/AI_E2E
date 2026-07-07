import { test, expect } from '@playwright/test';

test.describe('Navigate to Product Detail Page from Home Page', () => {
  test('1aj1OubR4v7jIhmriH5w-_flow_navigate_to_product_page', async ({ page }) => {
    await page.locator('//div[@class=\'nav-progressive-content\']//a[contains(@href,\'/dp\')] | //a[@data-cel-widget=\'p13n-sc-product-title-0\']').click();
  });
});
