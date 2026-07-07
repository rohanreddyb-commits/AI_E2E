import { test, expect } from '@playwright/test';

test.describe('Validate navigation to details page via search result', () => {
  test('1x2IMr4EnUk6qe9nntHu1_scenario_05', async ({ page }) => {
    await page.locator('#search-results > *:not(script)').click();
  });
});
