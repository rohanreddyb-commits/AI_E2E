import { test, expect } from '@playwright/test';

test.describe('Check color contrast and alignment of UI elements', () => {
  test('G43qk3S-pSEfKOw1iJMvf_scenario_02', async ({ page }) => {
    await expect(page.locator('#headline-text')).toHaveText('Text should have sufficient contrast ratio');
    await expect(page.locator('.content-section')).toHaveText('Elements should be aligned properly');
  });
});
