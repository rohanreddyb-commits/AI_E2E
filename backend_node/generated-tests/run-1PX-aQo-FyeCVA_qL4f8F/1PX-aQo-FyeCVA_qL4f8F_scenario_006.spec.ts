import { test, expect } from '@playwright/test';

test.describe('Check ARIA labels for all interactive elements', () => {
  test('1PX-aQo-FyeCVA_qL4f8F_scenario_006', async ({ page }) => {
    await page.getByRole('button').waitFor();
    const buttonAriaLabel = await page.locator('[role="button"]').getAttribute('aria-label');
    expect(buttonAriaLabel).toBeDefined();
    expect(buttonAriaLabel).not.toBeNull();
  });
});
