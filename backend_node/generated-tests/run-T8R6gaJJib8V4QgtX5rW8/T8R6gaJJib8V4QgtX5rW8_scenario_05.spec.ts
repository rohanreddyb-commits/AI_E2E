import { test, expect } from '@playwright/test';

test.describe('Multi-Page Navigation to Video Detail Page', () => {
  test('T8R6gaJJib8V4QgtX5rW8_scenario_05', async ({ page }) => {
    await page.locator('[aria-label="Open menu"]').click();
    await page.locator('[aria-label="Select video to view details"]').click();
  });
});
