# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-4EFmF1VgBC3PwDdz4GE9J\scenario_4.spec.ts >> Validate form field validation and error handling >> scenario_4
- Location: generated-tests\run-4EFmF1VgBC3PwDdz4GE9J\scenario_4.spec.ts:4:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator:  locator('.error-message')
Expected: visible
Received: undefined

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for locator('.error-message')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Validate form field validation and error handling', () => {
  4 |   test('scenario_4', async ({ page }) => {
  5 |     page.locator('#email-input').fill('invalid_email');
> 6 |     expect(page.locator('.error-message')).toBeVisible();
    |                                            ^ Error: expect(locator).toBeVisible() failed
  7 |   });
  8 | });
  9 | 
```