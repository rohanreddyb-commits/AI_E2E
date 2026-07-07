import { test, expect } from '@playwright/test';

test.describe('Inspect text for spelling and grammar errors', () => {
  test('QSxlT-fWz1tCazYcVg4VS_scenario_03', async ({ page }) => {
    page.getByRole('heading', { name: ':not(empty)' }).forEach(async heading => {
      expect(heading).toHaveText({
        fulfill: text => !/\b\w{2,}\b/.test(text),
        message: () => 'Heading contains spelling errors or grammatical mistakes'
      });
    });
    
    page.getByRole('link').forEach(async link => {
      expect(link).toHaveText({
        fulfill: text => !/\b\w{2,}\b/.test(text),
        message: () => 'Link contains spelling errors or grammatical mistakes'
      });
    });
    
    page.locator('p').forEach(async paragraph => {
      expect(paragraph).toHaveText({
        fulfill: text => !/\b\w{2,}\b/.test(text),
        message: () => 'Paragraph contains spelling errors or grammatical mistakes'
      });
    });
  });
});
