import { test, expect } from '@playwright/test';

test.describe('Check for Typos and Grammar in Texts', () => {
  test('R6hqQ7I-b9KtTlymqmQMD_scenario_03', async ({ page }) => {
    await expect(page.locator('.video-title, .byline a')).toHaveText('No typos or grammatical errors should be present');
  });
});
