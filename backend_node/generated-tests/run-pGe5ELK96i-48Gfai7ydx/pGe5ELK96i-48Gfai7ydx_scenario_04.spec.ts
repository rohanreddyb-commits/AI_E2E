import { test, expect } from '@playwright/test';

test.describe('Validate the registration form on the \'Register\' page', () => {
  test('pGe5ELK96i-48Gfai7ydx_scenario_04', async ({ page }) => {
    await page.goto('/register');
    await page.locator('[name=\'FirstName\']').fill('TestFirstName');
    await page.locator('[name=\'LastName\']').fill('TestLastName');
    await page.locator('[name=\'Email\']').fill('test@example.com');
    await page.locator('[name=\'Password\']').fill('TestPassword123');
    await page.locator('[name=\'register-button\']').click();
  });
});
