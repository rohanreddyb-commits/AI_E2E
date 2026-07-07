# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-1aj1OubR4v7jIhmriH5w-\1aj1OubR4v7jIhmriH5w-_content_verify_text_for_errors.spec.ts >> Verify Texts and Labels on Home Page >> 1aj1OubR4v7jIhmriH5w-_content_verify_text_for_errors
- Location: generated-tests\run-1aj1OubR4v7jIhmriH5w-\1aj1OubR4v7jIhmriH5w-_content_verify_text_for_errors.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('//h1[@class=\'nav-h-bar-title\']')
Expected: "Text within the h1 element should be free of errors"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('//h1[@class=\'nav-h-bar-title\']')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Verify Texts and Labels on Home Page', () => {
  4 |   test('1aj1OubR4v7jIhmriH5w-_content_verify_text_for_errors', async ({ page }) => {
> 5 |     await expect(page.locator('//h1[@class=\'nav-h-bar-title\']')).toHaveText('Text within the h1 element should be free of errors');
    |                                                                    ^ Error: expect(locator).toHaveText(expected) failed
  6 |     await expect(page.locator('//a[@id=\'nav-logo-sprites\']')).toHaveText('Link text for logo should be correctly described and without errors');
  7 |   });
  8 | });
  9 | 
```