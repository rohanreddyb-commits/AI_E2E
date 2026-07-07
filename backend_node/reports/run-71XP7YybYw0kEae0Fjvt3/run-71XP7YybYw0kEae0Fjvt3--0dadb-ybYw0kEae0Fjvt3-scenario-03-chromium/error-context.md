# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-71XP7YybYw0kEae0Fjvt3\71XP7YybYw0kEae0Fjvt3_scenario_03.spec.ts >> Check for Typos in 'Subscribe' Text >> 71XP7YybYw0kEae0Fjvt3_scenario_03
- Location: generated-tests\run-71XP7YybYw0kEae0Fjvt3\71XP7YybYw0kEae0Fjvt3_scenario_03.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: .subscribe-button::text
Expected: "text is correct and error-free"
Error: Unexpected token ":" while parsing css selector ".subscribe-button::text". Did you mean to CSS.escape it?

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for .subscribe-button::text

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Check for Typos in \'Subscribe\' Text', () => {
  4 |   test('71XP7YybYw0kEae0Fjvt3_scenario_03', async ({ page }) => {
> 5 |     await expect(page.locator('.subscribe-button::text')).toHaveText('text is correct and error-free');
    |                                                           ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```