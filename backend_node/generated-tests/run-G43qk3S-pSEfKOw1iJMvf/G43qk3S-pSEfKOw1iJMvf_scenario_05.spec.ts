import { test, expect } from '@playwright/test';

test.describe('Test multi-page navigation flows', () => {
  test('G43qk3S-pSEfKOw1iJMvf_scenario_05', async ({ page }) => {
    await page.locator('.nav-link').click();
    await expect(page.locator('#secondary-page')).toHaveText('Secondary page should load correctly and retain session state');
  });
});
