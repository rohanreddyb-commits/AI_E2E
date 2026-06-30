import { test, expect } from '@playwright/test';

test.describe('Verify Login Page UI', () => {
  test('test_scenario_1', async ({ page }) => {
    await page.goto('https://example.com/login');
    expect(await page.getByRole('textbox', { name: 'Username' })).toBeVisible();
    await page.getByRole('textbox', { name: 'Username' }).fill('admin');
    await page.getByRole('button', { name: 'Log in' }).click();
  });
});
