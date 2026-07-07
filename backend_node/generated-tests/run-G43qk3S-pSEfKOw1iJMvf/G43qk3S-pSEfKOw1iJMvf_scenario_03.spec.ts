import { test, expect } from '@playwright/test';

test.describe('Inspect page text for content errors', () => {
  test('G43qk3S-pSEfKOw1iJMvf_scenario_03', async ({ page }) => {
    await expect(page.locator('.cta-button')).toHaveText('CTA text should be clear and descriptive');
    await expect(page.locator('#content-description')).toHaveText('Text content should have no grammatical errors or typos');
  });
});
