import { test, expect } from '@playwright/test';

test.describe('Validate multi-page navigation from Amazon homepage', () => {
  test('WGkcy1pPesA0r35JCGghS_scenario_04', async ({ page }) => {
    await page.locator('[aria-label=\'View more deals\']').click();
    await expect(page.locator('//h1[contains(@class, \'a-size-large\')]')).toHaveText('Title of the new page should match expected content');
  });
});
