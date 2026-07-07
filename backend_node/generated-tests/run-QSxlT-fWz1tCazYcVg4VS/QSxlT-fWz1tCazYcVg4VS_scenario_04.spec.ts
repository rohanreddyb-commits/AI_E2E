import { test, expect } from '@playwright/test';

test.describe('Validate form operations', () => {
  test('QSxlT-fWz1tCazYcVg4VS_scenario_04', async ({ page }) => {
    {
      "id": "QSxlT-fWz1tCazYcVg4VS_scenario_04",
      "type": "functional",
      "name": "Validate form operations",
      "steps": [
        {
          "action": "type",
          "target": "#username",
          "value": "testuser123"
        },
        {
          "action": "verify",
          "target": "#username + .error",
          "assertion": () => expect(page.locator("#username + .error")).toBeHidden()
        }
      ]
    }
  });
});
