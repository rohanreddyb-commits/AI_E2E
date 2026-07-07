import { test, expect } from '@playwright/test';

test.describe('Check for Typos and Grammar in Video Descriptions', () => {
  test('T8R6gaJJib8V4QgtX5rW8_scenario_03', async ({ page }) => {
    await expect(page.locator('[aria-label or video description]')).toHaveText('Text should be free of spelling and grammatical errors');
  });
});
