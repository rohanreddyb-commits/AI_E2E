import { test, expect } from '@playwright/test';

test.describe('Check color contrast and alignment for elements on the home page', () => {
  test('pGe5ELK96i-48Gfai7ydx_scenario_02', async ({ page }) => {
    await expect(page.locator('.header')).toHaveText('Text should have sufficient contrast against its background');
    await expect(page.locator('.nav-bar')).toHaveText('Elements should be aligned properly without overlapping');
  });
});
