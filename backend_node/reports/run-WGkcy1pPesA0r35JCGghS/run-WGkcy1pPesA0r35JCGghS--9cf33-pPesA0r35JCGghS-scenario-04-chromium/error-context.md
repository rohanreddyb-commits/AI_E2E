# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-WGkcy1pPesA0r35JCGghS\WGkcy1pPesA0r35JCGghS_scenario_04.spec.ts >> Validate multi-page navigation from Amazon homepage >> WGkcy1pPesA0r35JCGghS_scenario_04
- Location: generated-tests\run-WGkcy1pPesA0r35JCGghS\WGkcy1pPesA0r35JCGghS_scenario_04.spec.ts:4:7

# Error details

```
Error: locator.click: Target page, context or browser has been closed
Call log:
  - waiting for locator('[aria-label=\'View more deals\']')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Validate multi-page navigation from Amazon homepage', () => {
  4 |   test('WGkcy1pPesA0r35JCGghS_scenario_04', async ({ page }) => {
> 5 |     await page.locator('[aria-label=\'View more deals\']').click();
    |                                                            ^ Error: locator.click: Target page, context or browser has been closed
  6 |     await expect(page.locator('//h1[contains(@class, \'a-size-large\')]')).toHaveText('Title of the new page should match expected content');
  7 |   });
  8 | });
  9 | 
```