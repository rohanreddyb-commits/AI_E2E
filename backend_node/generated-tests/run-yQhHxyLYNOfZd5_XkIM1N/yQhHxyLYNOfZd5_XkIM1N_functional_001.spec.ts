import { test, expect } from '@playwright/test';

test.describe('Form Validation and Error Handling', () => {
  test('yQhHxyLYNOfZd5_XkIM1N_functional_001', async ({ page }) => {
    await page.navigate('#contact-form');
    const submitButton = page.getByRole('button', { name: 'Submit' });
    await expect(submitButton).toBeEnabled();
    await submitButton.click();
    const errorMessages = page.locator('.error-message');
    await expect(errorMessages).toHaveCount(1);
    await expect(errorMessages.first()).toHaveText('Please fill out this field.');
  });
});
