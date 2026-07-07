import { test, expect } from '@playwright/test';

test.describe('Test multi-page navigation from the home page to \'Register\' and back', () => {
  test('pGe5ELK96i-48Gfai7ydx_scenario_05', async ({ page }) => {
    await page.goto('/register');
    await page.locator('[name=\'FirstName\']').fill('TestFirstName');
    await page.locator('.cancel-button').click();
  });
});
