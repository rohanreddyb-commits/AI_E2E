# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-Z7LtP0leQgUnBNEbjbZoc\Z7LtP0leQgUnBNEbjbZoc_ui_ux02.spec.ts >> Color Contrast for Logo and Text >> Z7LtP0leQgUnBNEbjbZoc_ui_ux02
- Location: generated-tests\run-Z7LtP0leQgUnBNEbjbZoc\Z7LtP0leQgUnBNEbjbZoc_ui_ux02.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('[role=\'logotype\'] and [class*=\'logo-text\']')
Expected: "Color contrast ratio should be >= 4.5:1"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('[role=\'logotype\'] and [class*=\'logo-text\']')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Color Contrast for Logo and Text', () => {
  4 |   test('Z7LtP0leQgUnBNEbjbZoc_ui_ux02', async ({ page }) => {
> 5 |     await expect(page.locator('[role=\'logotype\'] and [class*=\'logo-text\']')).toHaveText('Color contrast ratio should be >= 4.5:1');
    |                                                                                  ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```