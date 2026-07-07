import { test, expect } from '@playwright/test';

test.describe('Verify touch targets on buttons and links', () => {
  test('QSxlT-fWz1tCazYcVg4VS_scenario_01', async ({ page }) => {
    const buttonAndLink = page.locator('[role="button"] or [role="link"]');
    const { width, height } = await buttonAndLink.boundingBox();
    
    expect(width).toBeGreaterThan(43);
    expect(height).toBeGreaterThan(43);
  });
});
