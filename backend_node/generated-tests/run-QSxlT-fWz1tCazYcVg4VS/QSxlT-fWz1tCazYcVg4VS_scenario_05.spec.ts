import { test, expect } from '@playwright/test';

test.describe('Check button click triggers correct page state transition', () => {
  test('QSxlT-fWz1tCazYcVg4VS_scenario_05', async ({ page }) => {
    await page.getByRole('button').click();
    const buttonLocator = page.locator('[role="button"]');
    
    expect(buttonLocator).toHaveAttribute('aria-pressed', 'true');
    expect(page).toHaveURL(/next-section/);
    // Alternatively, if a modal is shown:
    // expect(page).toHaveXPath('//div[@class="modal-is-open"]');
    // const modalLocator = page.locator('//div[@class="modal-is-open"]');
    // expect(modalLocator).toBeVisible();
  });
});
