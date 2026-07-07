import { test, expect } from '@playwright/test';

test.describe('Validate navigation to the \'Dashboard\' page from other pages in the application', () => {
  test('wWNEMGgUol10EhuYU4fkq_scenario_5', async ({ page }) => {
    await page.goto('/web/index.php/dashboard/index');
  });
});
