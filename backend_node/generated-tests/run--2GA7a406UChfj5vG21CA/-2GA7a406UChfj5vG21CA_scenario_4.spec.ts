import { test, expect } from '@playwright/test';

test.describe('Validate login form operations', () => {
  test('-2GA7a406UChfj5vG21CA_scenario_4', async ({ page }) => {
    await page.locator('#txtUsername').fill('admin');
    await page.locator('#txtPassword').fill('admin');
    await page.locator('.orangehrm-login-button').click();
  });
});
