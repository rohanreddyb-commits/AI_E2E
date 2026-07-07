import { test, expect } from '@playwright/test';

test.describe('Validate form field validation for email input', () => {
  test('w79yjwUNweP8_FIJteDHe_scenario_4', async ({ page }) => {
    await page.locator('#email-field').fill('invalidEmail');
    await page.locator('#email-field').fill('validEmail@example.com');
  });
});
