import { test, expect } from '@playwright/test';

test.describe('Validate login form operations', () => {
  test('5dNH0pEmZGOU_UFMrQajR_scenario_4', async ({ page }) => {
    await page.goto('#login-button');
    await page.locator('#Email').fill('test@example.com');
    await page.locator('#Password').fill('password123');
    await page.locator('#login-button').click();
    await page.locator('#Email').fill('invaliduser@example.com');
    await page.locator('#Password').fill('wrongpassword');
    await page.locator('#login-button').click();
  });
});
