import { test, expect } from '@playwright/test';

test.describe('Check color contrast for text elements', () => {
  test('scenario_2', async ({ page }) => {
    await expect(page.locator('.body-text')).toHaveAccessibleName({ value: 'Contrast ratio should be at least 4.5:1' });
  });
});
