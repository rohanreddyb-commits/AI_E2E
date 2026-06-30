import { test, expect } from '@playwright/test';

test.describe('Test navigation to details page', () => {
  test('scenario_5', async ({ page }) => {
    page.getByRole("link", { selector: ".details-link" }).click();
    expect(page).toHaveURL("/details");
  });
});
