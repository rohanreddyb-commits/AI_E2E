import { test, expect } from '@playwright/test';

test.describe('Verify touch target size for interactive elements', () => {
  test('scenario_01', async ({ page }) => {
    page.getByRole('button', { exact: /button/ }).click();
    expect(page.locator('[role=button][aria-label~=button]')).toHavegrabbable(true).and.toHaveHeight greaterThan(43).and.toHaveWidth greaterThan(43);
  });
});
