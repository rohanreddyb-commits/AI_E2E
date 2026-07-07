import { test, expect } from '@playwright/test';

test.describe('Check login page texts for typos and grammar', () => {
  test('n25-1W0c6HxLa0nC1u8YO_scenario_003', async ({ page }) => {
    await expect(page.locator('#loginBtn, #usernameLabel, #passwordLabel')).toHaveText('Texts must be free of typos and correct grammar');
  });
});
