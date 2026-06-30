import { test, expect } from '@playwright/test';

test.describe('Inspect CTAs for clarity and descriptiveness', () => {
  test('1PX-aQo-FyeCVA_qL4f8F_scenario_008', async ({ page }) => {
    await page.getByRole('button', { selector: '[data-testid="cta-button"]' }).isVisible();
    expect(await page.locator('[data-testid="cta-button"]').innerText()).toBeVisible();
  });
});
