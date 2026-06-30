import { test, expect } from '@playwright/test';

test.describe('Inspect page texts for typos and spelling errors', () => {
  test('1PX-aQo-FyeCVA_qL4f8F_scenario_003', async ({ page }) => {
    await page.getByRole('paragraph').forEach(async paragraph => {
      const text = await paragraph.textContent();
      expect(text).not.toContain('typos');
      expect(text).not.toContain('spelling errors');
      expect(text).not.toContain('grammatical mistakes');
    });
  });
});
