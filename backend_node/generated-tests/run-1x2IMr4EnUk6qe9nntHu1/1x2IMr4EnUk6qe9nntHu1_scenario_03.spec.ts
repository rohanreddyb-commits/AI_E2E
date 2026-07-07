import { test, expect } from '@playwright/test';

test.describe('Check for typos and grammatical errors in the header', () => {
  test('1x2IMr4EnUk6qe9nntHu1_scenario_03', async ({ page }) => {
    await expect(page.locator('#header > *:not(script)')).toHaveText('Header texts should be free of typos and grammatical errors.');
  });
});
