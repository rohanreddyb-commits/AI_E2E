import { test, expect } from '@playwright/test';

test.describe('Check color contrast and alignment', () => {
  test('LZgtuA072A0Y0rcjZ2pgU_scenario_002', async ({ page }) => {
    await expect(page.locator('.header, .content, .footer')).toHaveText('Color contrast should be sufficient and visual alignment is correct');
  });
});
