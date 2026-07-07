# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-WGkcy1pPesA0r35JCGghS\WGkcy1pPesA0r35JCGghS_scenario_02.spec.ts >> Check for typos and grammar on Amazon homepage >> WGkcy1pPesA0r35JCGghS_scenario_02
- Location: generated-tests\run-WGkcy1pPesA0r35JCGghS\WGkcy1pPesA0r35JCGghS_scenario_02.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('//span[contains(@class, \'a-size-medium\')]')
Expected: "All text should be free of typos and grammatical errors"
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('//span[contains(@class, \'a-size-medium\')]')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Check for typos and grammar on Amazon homepage', () => {
  4 |   test('WGkcy1pPesA0r35JCGghS_scenario_02', async ({ page }) => {
> 5 |     await expect(page.locator('//span[contains(@class, \'a-size-medium\')]')).toHaveText('All text should be free of typos and grammatical errors');
    |                                                                               ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```