import { test, expect } from '@playwright/test';

test.describe('Touch Target Size for Dashboard Buttons', () => {
  test('FGw3zS-AdNquc5DinsLp6_scenario_01', async ({ page }) => {
    await page.locator('#welcome-screen-button').click();
    await expect(page.locator('.oxd-switch--label')).toHaveText('Switch label and control area are properly aligned and touchable');
  });
});
