import { test, expect } from '@playwright/test';

test.describe('Dashboard Button Clicks', () => {
  test('FGw3zS-AdNquc5DinsLp6_scenario_04', async ({ page }) => {
    await page.locator('.oxd-topbar__logo').click();
    await page.locator('#welcome-screen-button').click();
  });
});
