import { test, expect } from '@playwright/test';

test.describe('Validate form field validation and error handling', () => {
  test('scenario_4', async ({ page }) => {
    page.locator('#email-input').fill('invalid_email');
    expect(page.locator('.error-message')).toBeVisible();
  });
});
