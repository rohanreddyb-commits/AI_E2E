import { test, expect } from '@playwright/test';

test.describe('Validate Navigation from Homepage to Video Details Page', () => {
  test('71XP7YybYw0kEae0Fjvt3_scenario_05', async ({ page }) => {
    await page.locator('.video-title').click();
  });
});
