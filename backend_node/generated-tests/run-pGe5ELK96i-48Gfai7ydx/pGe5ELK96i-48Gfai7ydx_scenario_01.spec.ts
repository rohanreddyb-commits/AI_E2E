import { test, expect } from '@playwright/test';

test.describe('Verify touch target sizes for navigation elements', () => {
  test('pGe5ELK96i-48Gfai7ydx_scenario_01', async ({ page }) => {
    await expect(page.locator('[data-test*=\'nav-link\']')).toHaveText('Touch target should be at least 44x44px');
  });
});
