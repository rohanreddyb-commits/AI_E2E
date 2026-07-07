import { test, expect } from '@playwright/test';

test.describe('Inspect texts and labels for typos, spelling errors, and correct grammar on the dashboard page', () => {
  test('hrk8Az3elNlVsXIvo6j1O_scenario_3', async ({ page }) => {
    await expect(page.locator('.oxd-text')).toHaveText('Text should be correct in spelling and grammar');
  });
});
