# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run--2GA7a406UChfj5vG21CA\-2GA7a406UChfj5vG21CA_scenario_1.spec.ts >> Verify touch target size for login button >> -2GA7a406UChfj5vG21CA_scenario_1
- Location: generated-tests\run--2GA7a406UChfj5vG21CA\-2GA7a406UChfj5vG21CA_scenario_1.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('.orangehrm-login-button')
Expected: "Button should have an ARIA role and its size should be at least 44x44px"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('.orangehrm-login-button')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Verify touch target size for login button', () => {
  4 |   test('-2GA7a406UChfj5vG21CA_scenario_1', async ({ page }) => {
> 5 |     await expect(page.locator('.orangehrm-login-button')).toHaveText('Button should have an ARIA role and its size should be at least 44x44px');
    |                                                           ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```