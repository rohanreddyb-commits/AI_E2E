import { test, expect } from '@playwright/test';

test.describe('Inspect texts for typos and grammar', () => {
  test('LZgtuA072A0Y0rcjZ2pgU_scenario_003', async ({ page }) => {
    await expect(page.locator('.product-name, .product-description, .button-text')).toHaveText('Text should be free of typos and correct grammar');
  });
});
