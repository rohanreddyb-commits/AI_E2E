import { test, expect } from '@playwright/test';

test.describe('Validate dashboard menu functionality', () => {
  test('dQABe_jUK_GrDChiQ3N2W_scenario_04', async ({ page }) => {
    await page.locator('[aria-label=\'Dashboard Menu\']').click();
    await expect(page.getByText('h1')).toHaveText('Page title is \'Dashboard\'');
  });
});
