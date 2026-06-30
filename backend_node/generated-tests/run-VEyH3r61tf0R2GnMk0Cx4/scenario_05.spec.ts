import { test, expect } from '@playwright/test';

test.describe('Test multi-page navigation flow', () => {
  test('scenario_05', async ({ page }) => {
    await page.navigate('/details');
    expect(page).toHaveURL(/\/details/);
  });
});
