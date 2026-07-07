import { test, expect } from '@playwright/test';

test.describe('Touch Target Accessibility for Login Button', () => {
  test('_zh09icsxilgGxmo6Rxqo_scenario_1', async ({ page }) => {
    await expect(page.locator('#loginButton')).toHaveText('Element with id \'loginButton\' should have a size of at least 44x44px');
  });
});
