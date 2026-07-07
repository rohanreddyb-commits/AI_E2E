import { test, expect } from '@playwright/test';

test.describe('Test navigation from login to dashboard', () => {
  test('-2GA7a406UChfj5vG21CA_scenario_5', async ({ page }) => {
    await page.locator('.orangehrm-login-button').click();
  });
});
