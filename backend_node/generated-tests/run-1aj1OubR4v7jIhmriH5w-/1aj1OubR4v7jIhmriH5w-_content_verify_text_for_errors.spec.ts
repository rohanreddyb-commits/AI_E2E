import { test, expect } from '@playwright/test';

test.describe('Verify Texts and Labels on Home Page', () => {
  test('1aj1OubR4v7jIhmriH5w-_content_verify_text_for_errors', async ({ page }) => {
    await expect(page.locator('//h1[@class=\'nav-h-bar-title\']')).toHaveText('Text within the h1 element should be free of errors');
    await expect(page.locator('//a[@id=\'nav-logo-sprites\']')).toHaveText('Link text for logo should be correctly described and without errors');
  });
});
