import { test, expect } from '@playwright/test';

test.describe('Inspect spelling errors in the video description', () => {
  test('UEcAZURpmXZBqRnM1dHHX_scenario_03', async ({ page }) => {
    await expect(page.locator('p[aria-label=\'Video description\']')).toHaveText('Description text should be free of spelling and grammatical errors');
  });
});
