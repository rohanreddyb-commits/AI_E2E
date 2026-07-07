# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-Gyrb3YeC9tjpzOHXVVl6g\Gyrb3YeC9tjpzOHXVVl6g_content_check_login_form.spec.ts >> Check for typos in the login form >> Gyrb3YeC9tjpzOHXVVl6g_content_check_login_form
- Location: generated-tests\run-Gyrb3YeC9tjpzOHXVVl6g\Gyrb3YeC9tjpzOHXVVl6g_content_check_login_form.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('[placeholder=Username], [placeholder=Password], .orangehrm-login-title, .orangehrm-login-cta')
Expected: "No typos or grammatical errors found"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('[placeholder=Username], [placeholder=Password], .orangehrm-login-title, .orangehrm-login-cta')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Check for typos in the login form', () => {
  4 |   test('Gyrb3YeC9tjpzOHXVVl6g_content_check_login_form', async ({ page }) => {
> 5 |     await expect(page.locator('[placeholder=Username], [placeholder=Password], .orangehrm-login-title, .orangehrm-login-cta')).toHaveText('No typos or grammatical errors found');
    |                                                                                                                                ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```