# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run--2GA7a406UChfj5vG21CA\-2GA7a406UChfj5vG21CA_scenario_6.spec.ts >> Verify alignment of login form elements >> -2GA7a406UChfj5vG21CA_scenario_6
- Location: generated-tests\run--2GA7a406UChfj5vG21CA\-2GA7a406UChfj5vG21CA_scenario_6.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('.orangehrm-login-container')
Expected: "Form elements should be well-aligned and visually consistent"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('.orangehrm-login-container')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Verify alignment of login form elements', () => {
  4 |   test('-2GA7a406UChfj5vG21CA_scenario_6', async ({ page }) => {
> 5 |     await expect(page.locator('.orangehrm-login-container')).toHaveText('Form elements should be well-aligned and visually consistent');
    |                                                              ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```