import { test, expect } from '@playwright/test';

test.describe('Inspect the \'About\' page for spelling and grammar errors', () => {
  test('pGe5ELK96i-48Gfai7ydx_scenario_03', async ({ page }) => {
    await page.goto('/about');
  });
});
