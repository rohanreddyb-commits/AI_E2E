import { test, expect } from '@playwright/test';

test.describe('Check color contrast and alignment of elements', () => {
  test('scenario_02', async ({ page }) => {
    await expect(page.locator('.page-content, .button, h1, h2, p')).toHaveAccessibleNameOrLabel()
    await expect(page.locator('.page-content, .button, h1, h2, p')).toHaveCSS('color', { 
      args: {
        'contrast-ratio': '>=4.5'
      }
    })
    await expect(page.locator('.page-content, .button, h1, h2, p')).toHaveCSS('text-align', 'center')
  });
});
