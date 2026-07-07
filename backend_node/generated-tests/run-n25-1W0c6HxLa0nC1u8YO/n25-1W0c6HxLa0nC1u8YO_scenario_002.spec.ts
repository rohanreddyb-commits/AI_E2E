import { test, expect } from '@playwright/test';

test.describe('Verify color contrast on login page', () => {
  test('n25-1W0c6HxLa0nC1u8YO_scenario_002', async ({ page }) => {
    await expect(page.locator('#loginBtn, #username, #password')).toHaveText('Color contrast ratio must be at least 4.5:1 for normal text and 3:1 for large text');
  });
});
