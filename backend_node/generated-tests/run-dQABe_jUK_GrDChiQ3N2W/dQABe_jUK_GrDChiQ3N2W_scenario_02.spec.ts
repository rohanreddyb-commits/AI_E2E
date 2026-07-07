import { test, expect } from '@playwright/test';

test.describe('Check color contrast for dashboard elements', () => {
  test('dQABe_jUK_GrDChiQ3N2W_scenario_02', async ({ page }) => {
    await expect(page.locator('[style*=\'color: #000000;\'] [style*=\'background-color: #ffffff;\']')).toHaveText('Contrast ratio >= 4.5:1');
    await expect(page.locator('[style*=\'color: #ffffff;\'] [style*=\'background-color: #000000;\']')).toHaveText('Contrast ratio >= 3:1');
  });
});
