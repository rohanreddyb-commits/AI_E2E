import { test, expect } from '@playwright/test';

test.describe('Click on Search Bar', () => {
  test('1aj1OubR4v7jIhmriH5w-_ui_ux_click_search_bar', async ({ page }) => {
    await page.locator('#nav-search-submit-button').click();
  });
});
