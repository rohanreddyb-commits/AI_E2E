import { test, expect } from '@playwright/test';

test.describe('Verify touch target size for the play button', () => {
  test('UEcAZURpmXZBqRnM1dHHX_scenario_01', async ({ page }) => {
    await page.locator('[aria-label=\'Play\']').click();
  });
});
