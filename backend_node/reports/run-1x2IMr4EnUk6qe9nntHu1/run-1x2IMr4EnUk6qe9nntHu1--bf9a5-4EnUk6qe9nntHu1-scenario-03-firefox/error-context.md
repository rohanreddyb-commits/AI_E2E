# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-1x2IMr4EnUk6qe9nntHu1\1x2IMr4EnUk6qe9nntHu1_scenario_03.spec.ts >> Check for typos and grammatical errors in the header >> 1x2IMr4EnUk6qe9nntHu1_scenario_03
- Location: generated-tests\run-1x2IMr4EnUk6qe9nntHu1\1x2IMr4EnUk6qe9nntHu1_scenario_03.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('#header > *:not(script)')
Expected: "Header texts should be free of typos and grammatical errors."
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('#header > *:not(script)')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Check for typos and grammatical errors in the header', () => {
  4 |   test('1x2IMr4EnUk6qe9nntHu1_scenario_03', async ({ page }) => {
> 5 |     await expect(page.locator('#header > *:not(script)')).toHaveText('Header texts should be free of typos and grammatical errors.');
    |                                                           ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```