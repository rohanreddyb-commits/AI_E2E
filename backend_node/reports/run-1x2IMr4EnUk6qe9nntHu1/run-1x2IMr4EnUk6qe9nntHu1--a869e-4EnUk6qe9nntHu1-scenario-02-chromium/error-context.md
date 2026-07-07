# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-1x2IMr4EnUk6qe9nntHu1\1x2IMr4EnUk6qe9nntHu1_scenario_02.spec.ts >> Verify color contrast for text elements >> 1x2IMr4EnUk6qe9nntHu1_scenario_02
- Location: generated-tests\run-1x2IMr4EnUk6qe9nntHu1\1x2IMr4EnUk6qe9nntHu1_scenario_02.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('body > *:not(script)')
Expected: "All text elements should have sufficient color contrast."
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('body > *:not(script)')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Verify color contrast for text elements', () => {
  4 |   test('1x2IMr4EnUk6qe9nntHu1_scenario_02', async ({ page }) => {
> 5 |     await expect(page.locator('body > *:not(script)')).toHaveText('All text elements should have sufficient color contrast.');
    |                                                        ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```