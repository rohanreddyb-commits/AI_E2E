import { test, expect } from '@playwright/test';

test.describe('Navigation from Dashboard to Other Pages', () => {
  test('FGw3zS-AdNquc5DinsLp6_scenario_05', async ({ page }) => {
    await page.locator('.oxd-topbar__menu').click();
    await page.locator('.oxd-dropdown-option--1').click();
  });
});
