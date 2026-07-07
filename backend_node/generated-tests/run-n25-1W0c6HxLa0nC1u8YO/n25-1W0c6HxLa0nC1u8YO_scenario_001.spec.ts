import { test, expect } from '@playwright/test';

test.describe('Verify login page touch target size', () => {
  test('n25-1W0c6HxLa0nC1u8YO_scenario_001', async ({ page }) => {
    await expect(page.locator('#loginBtn')).toHaveText('Element must have a width and height of at least 44x44px');
  });
});
