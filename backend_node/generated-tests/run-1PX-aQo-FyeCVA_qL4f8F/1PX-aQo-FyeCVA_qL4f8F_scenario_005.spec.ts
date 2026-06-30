import { test, expect } from '@playwright/test';

test.describe('Test multi-page navigation flow', () => {
  test('1PX-aQo-FyeCVA_qL4f8F_scenario_005', async ({ page }) => {
    {
      "id": "1PX-aQo-FyeCVA_qL4f8F_scenario_005",
      "type": "flow",
      "name": "Test multi-page navigation flow",
      "description": "Validate that navigating from one page to another preserves session state and loads the correct content.",
      "priority": "medium",
      "steps": [
        {
          "action": "click",
          "target": "[data-testid='nav-link']",
          "value": null,
          "assertion": "Correct details page is loaded with expected data"
        }
      ]
    }.click(page.getByRole('link', { selector: '[data-testid="nav-link"]' })).then(() => {
      const detailsPage = page.locator('[data-testid="details-page"]');
      expect(detailsPage).toBeVisible();
      const pageTitle = detailsPage.locator('[data-testid="page-title"]');
      expect(pageTitle).toHaveText('Expected Page Title');
      const contentSection = detailsPage.locator('[data-testid="content-section"]');
      expect(contentSection).toHaveText('Expected Content Text');
    });
  });
});
