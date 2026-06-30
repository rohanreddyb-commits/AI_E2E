import { test, expect } from '@playwright/test';

test.describe('Inspect text content for typos and grammar', () => {
  test('scenario_03', async ({ page }) => {
    page.locator("//span[@class='text-content']").textContent().then(text => {
      expect(text).toBeFreeOfTyposAndGrammarErrors()
    })
  });
});
