# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-Gyrb3YeC9tjpzOHXVVl6g\Gyrb3YeC9tjpzOHXVVl6g_ui_ux_color_contrast.spec.ts >> Check color contrast and alignment for login page >> Gyrb3YeC9tjpzOHXVVl6g_ui_ux_color_contrast
- Location: generated-tests\run-Gyrb3YeC9tjpzOHXVVl6g\Gyrb3YeC9tjpzOHXVVl6g_ui_ux_color_contrast.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('.orangehrm-login-username, .orangehrm-login-password, .orangehrm-login-button, [placeholder=Username], [placeholder=Password]')
Expected: "All elements have sufficient color contrast and are visually aligned"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('.orangehrm-login-username, .orangehrm-login-password, .orangehrm-login-button, [placeholder=Username], [placeholder=Password]')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Check color contrast and alignment for login page', () => {
  4 |   test('Gyrb3YeC9tjpzOHXVVl6g_ui_ux_color_contrast', async ({ page }) => {
> 5 |     await expect(page.locator('.orangehrm-login-username, .orangehrm-login-password, .orangehrm-login-button, [placeholder=Username], [placeholder=Password]')).toHaveText('All elements have sufficient color contrast and are visually aligned');
    |                                                                                                                                                                 ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```