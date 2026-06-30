import { test, expect } from '@playwright/test';

test.describe('Check touch target size on primary button', () => {
  test('1PX-aQo-FyeCVA_qL4f8F_scenario_001', async ({ page }) => {
    const primaryButton = page.locator('[data-testid="primary-button"]');
    
    await expect(primaryButton).toBeVisible();
    
    const { width, height } = await primaryButton.boundingBox();
    expect(width).toBeGreaterThan(44);
    expect(height).toBeGreaterThan(44);
  });
});
