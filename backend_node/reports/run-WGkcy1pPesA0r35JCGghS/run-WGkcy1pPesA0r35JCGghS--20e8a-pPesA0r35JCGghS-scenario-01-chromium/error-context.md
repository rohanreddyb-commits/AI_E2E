# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-WGkcy1pPesA0r35JCGghS\WGkcy1pPesA0r35JCGghS_scenario_01.spec.ts >> Verify touch targets on Amazon homepage >> WGkcy1pPesA0r35JCGghS_scenario_01
- Location: generated-tests\run-WGkcy1pPesA0r35JCGghS\WGkcy1pPesA0r35JCGghS_scenario_01.spec.ts:4:7

# Error details

```
Error: locator.click: Target page, context or browser has been closed
Call log:
  - waiting for locator('[role=\'button\']')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Verify touch targets on Amazon homepage', () => {
  4 |   test('WGkcy1pPesA0r35JCGghS_scenario_01', async ({ page }) => {
> 5 |     await page.locator('[role=\'button\']').click();
    |                                             ^ Error: locator.click: Target page, context or browser has been closed
  6 |     await page.locator('[aria-label=\'Search\'] button').click();
  7 |   });
  8 | });
  9 | 
```