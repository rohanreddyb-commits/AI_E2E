import { test, expect } from '@playwright/test';

test.describe('Validate form field validation and error handling', () => {
  test('scenario_04', async ({ page }) => {
    await page.getByRole('textbox', { name: 'Username' }).fill('testuser123');
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(page).toHaveSelector('.error-message');
  });
});
