import { test, expect } from '@playwright/test';

test.describe('Test multi-page navigation flow for session preservation', () => {
  test('QSxlT-fWz1tCazYcVg4VS_scenario_06', async ({ page }) => {
    {
      "steps": [
        async () => {
          await page.goto('/details');
          expect(page.locator('[data-session-data]')).toHaveText('session data intact');
        },
        async () => {
          const button = page.getByRole('button');
          await button.click();
          expect(button).toBeVisible();
          const box = await button.boundingBox();
          expect(box).not.toBeNull();
          expect(box!.width).toBeGreaterThan(43);
        }
      ]
    }
  });
});
