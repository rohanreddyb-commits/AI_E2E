import { test, expect } from '@playwright/test';

test.describe('Typos in Navigation Links', () => {
  test('_zh09icsxilgGxmo6Rxqo_scenario_3', async ({ page }) => {
    await expect(page.locator('//a[@href=\'/dashboard\']')).toHaveText('Text of the link should be \'Dashboard\'');
  });
});
