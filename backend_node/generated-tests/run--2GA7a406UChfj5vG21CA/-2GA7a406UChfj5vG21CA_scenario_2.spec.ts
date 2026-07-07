import { test, expect } from '@playwright/test';

test.describe('Check color contrast for login form elements', () => {
  test('-2GA7a406UChfj5vG21CA_scenario_2', async ({ page }) => {
    await expect(page.locator('input[placeholder=\'Username\'], label[for=\'txtUsername\']')).toHaveText('Text should have a color contrast ratio of at least 4.5:1');
  });
});
