import { test, expect } from '@playwright/test';

test.describe('Check for typos in dashboard content', () => {
  test('dQABe_jUK_GrDChiQ3N2W_scenario_03', async ({ page }) => {
    await expect(page.locator('[class=\'oxd-text oxd-text--p\']')).toHaveText('No typos or grammatical errors found');
  });
});
