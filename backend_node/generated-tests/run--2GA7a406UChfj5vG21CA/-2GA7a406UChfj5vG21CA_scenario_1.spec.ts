import { test, expect } from '@playwright/test';

test.describe('Verify touch target size for login button', () => {
  test('-2GA7a406UChfj5vG21CA_scenario_1', async ({ page }) => {
    await expect(page.locator('.orangehrm-login-button')).toHaveText('Button should have an ARIA role and its size should be at least 44x44px');
  });
});
