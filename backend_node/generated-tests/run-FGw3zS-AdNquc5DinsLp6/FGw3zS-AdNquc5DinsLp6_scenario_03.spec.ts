import { test, expect } from '@playwright/test';

test.describe('Texts for Dashboard Elements', () => {
  test('FGw3zS-AdNquc5DinsLp6_scenario_03', async ({ page }) => {
    await expect(page.locator('.oxd-text--h5')).toHaveText('Dashboard title should be free of errors');
    await expect(page.locator('.oxd-text--label')).toHaveText('All labels on the dashboard should have correct grammar and no typos');
  });
});
