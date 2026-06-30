import { test, expect } from '@playwright/test';

test.describe('Test navigation to details page from list or menu', () => {
  test('1PX-aQo-FyeCVA_qL4f8F_scenario_009', async ({ page }) => {
    await page.getByRole('link', { selector: '[data-testid="list-item"]' }).click();
    expect(page).toHaveURL(/details\/.*/);
  });
});
