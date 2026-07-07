import { test, expect } from '@playwright/test';

test.describe('Multi-Page Navigation Flow', () => {
  test('yQhHxyLYNOfZd5_XkIM1N_flow_001', async ({ page }) => {
    await page.locator('.nav-item').click();
    await page.goto('/details-page');
  });
});
