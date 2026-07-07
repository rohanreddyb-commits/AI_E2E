import { test, expect } from '@playwright/test';

test.describe('Validate navigation from dashboard to other pages', () => {
  test('dQABe_jUK_GrDChiQ3N2W_scenario_05', async ({ page }) => {
    await page.locator('[href=\'/web/index.php/recruitment/recruitment_list\']').click();
    await expect(page.getByText('h1')).toHaveText('Page title is \'Recruitment List\'');
  });
});
