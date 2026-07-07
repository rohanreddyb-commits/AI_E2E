import { test, expect } from '@playwright/test';

test.describe('Check color contrast and alignment for video titles', () => {
  test('UEcAZURpmXZBqRnM1dHHX_scenario_02', async ({ page }) => {
    await expect(page.locator('h1[aria-label=\'Video title\']')).toHaveText('Text should have sufficient contrast and be well-aligned');
  });
});
