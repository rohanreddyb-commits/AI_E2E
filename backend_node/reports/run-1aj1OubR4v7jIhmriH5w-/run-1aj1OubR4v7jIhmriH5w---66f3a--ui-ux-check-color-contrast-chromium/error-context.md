# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-1aj1OubR4v7jIhmriH5w-\1aj1OubR4v7jIhmriH5w-_ui_ux_check_color_contrast.spec.ts >> Check Color Contrast on Logo >> 1aj1OubR4v7jIhmriH5w-_ui_ux_check_color_contrast
- Location: generated-tests\run-1aj1OubR4v7jIhmriH5w-\1aj1OubR4v7jIhmriH5w-_ui_ux_check_color_contrast.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('#nav-logo-sprites')
Expected: "Color contrast ratio for the logo should be >= 4.5:1"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('#nav-logo-sprites')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Check Color Contrast on Logo', () => {
  4 |   test('1aj1OubR4v7jIhmriH5w-_ui_ux_check_color_contrast', async ({ page }) => {
> 5 |     await expect(page.locator('#nav-logo-sprites')).toHaveText('Color contrast ratio for the logo should be >= 4.5:1');
    |                                                     ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```