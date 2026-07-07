import { test, expect } from '@playwright/test';

test.describe('Verify login form texts and labels for typos', () => {
  test('-2GA7a406UChfj5vG21CA_scenario_3', async ({ page }) => {
    await expect(page.locator('#loginform label[for=\'txtUsername\'], #loginform input[placeholder=\'Username\']')).toHaveText('Texts should be free of typos and grammatical errors');
    await expect(page.locator('#loginform label[for=\'txtPassword\'], #loginform input[placeholder=\'Password\']')).toHaveText('Texts should be free of typos and grammatical errors');
  });
});
