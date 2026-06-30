import { test, expect } from '@playwright/test';

test.describe('Verify touch target size for button element', () => {
  test('scenario_1', async ({ page }) => {
    page.goto('/')
    const button = page.locator('.primary-button')
    expect(button.boundingBox()).toBeAbove({ width: 44, height: 44 })
  });
});
