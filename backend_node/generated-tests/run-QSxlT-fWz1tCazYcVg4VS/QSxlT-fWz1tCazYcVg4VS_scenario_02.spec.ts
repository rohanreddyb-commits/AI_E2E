import { test, expect } from '@playwright/test';

test.describe('Check color contrast for text elements', () => {
  test('QSxlT-fWz1tCazYcVg4VS_scenario_02', async ({ page }) => {
    await expect(page.locator('body *:not([aria-label]), a, button, input, textarea')).toHaveAccessibleNameOrDescription({ 
      contrastRatio: { min: 4.5 } 
    });
  });
});
