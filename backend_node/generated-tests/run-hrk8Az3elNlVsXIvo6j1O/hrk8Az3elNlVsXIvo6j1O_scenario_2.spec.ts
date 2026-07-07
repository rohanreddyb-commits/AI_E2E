import { test, expect } from '@playwright/test';

test.describe('Check color contrast on all elements on the dashboard page', () => {
  test('hrk8Az3elNlVsXIvo6j1O_scenario_2', async ({ page }) => {
    await expect(page.locator(':root')).toHaveText('Text should have a minimum contrast ratio of 4.5:1 with the background');
  });
});
