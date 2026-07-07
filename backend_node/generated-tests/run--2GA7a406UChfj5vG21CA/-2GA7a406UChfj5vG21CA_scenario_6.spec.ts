import { test, expect } from '@playwright/test';

test.describe('Verify alignment of login form elements', () => {
  test('-2GA7a406UChfj5vG21CA_scenario_6', async ({ page }) => {
    await expect(page.locator('.orangehrm-login-container')).toHaveText('Form elements should be well-aligned and visually consistent');
  });
});
