# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run--2GA7a406UChfj5vG21CA\-2GA7a406UChfj5vG21CA_scenario_2.spec.ts >> Check color contrast for login form elements >> -2GA7a406UChfj5vG21CA_scenario_2
- Location: generated-tests\run--2GA7a406UChfj5vG21CA\-2GA7a406UChfj5vG21CA_scenario_2.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('input[placeholder=\'Username\'], label[for=\'txtUsername\']')
Expected: "Text should have a color contrast ratio of at least 4.5:1"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('input[placeholder=\'Username\'], label[for=\'txtUsername\']')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Check color contrast for login form elements', () => {
  4 |   test('-2GA7a406UChfj5vG21CA_scenario_2', async ({ page }) => {
> 5 |     await expect(page.locator('input[placeholder=\'Username\'], label[for=\'txtUsername\']')).toHaveText('Text should have a color contrast ratio of at least 4.5:1');
    |                                                                                               ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```