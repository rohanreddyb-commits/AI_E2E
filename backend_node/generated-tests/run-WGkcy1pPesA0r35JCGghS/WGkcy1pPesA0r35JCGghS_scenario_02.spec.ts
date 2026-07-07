import { test, expect } from '@playwright/test';

test.describe('Check for typos and grammar on Amazon homepage', () => {
  test('WGkcy1pPesA0r35JCGghS_scenario_02', async ({ page }) => {
    await expect(page.locator('//span[contains(@class, \'a-size-medium\')]')).toHaveText('All text should be free of typos and grammatical errors');
  });
});
