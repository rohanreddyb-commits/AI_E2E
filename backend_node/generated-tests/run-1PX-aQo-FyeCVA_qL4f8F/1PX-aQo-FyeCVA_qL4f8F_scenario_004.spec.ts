import { test, expect } from '@playwright/test';

test.describe('Validate form field validations', () => {
  test('1PX-aQo-FyeCVA_qL4f8F_scenario_004', async ({ page }) => {
    await page.getByRole('textbox', { selector: '[data-testid="form-field"]' }).type('invalid input');
    const errorMessages = page.locator('[role="alert"]').all();
    expect(errorMessages).toHaveCount(1);
    
    await page.getByRole('textbox', { selector: '[data-testid="form-field"]' }).fill('valid input');
    const validInputErrorMessages = page.locator('[role="alert"]').all();
    expect(validInputErrorMessages).toHaveCount(0);
  });
});
