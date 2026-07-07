# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-dQABe_jUK_GrDChiQ3N2W\dQABe_jUK_GrDChiQ3N2W_scenario_03.spec.ts >> Check for typos in dashboard content >> dQABe_jUK_GrDChiQ3N2W_scenario_03
- Location: generated-tests\run-dQABe_jUK_GrDChiQ3N2W\dQABe_jUK_GrDChiQ3N2W_scenario_03.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('[class=\'oxd-text oxd-text--p\']')
Expected: "No typos or grammatical errors found"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('[class=\'oxd-text oxd-text--p\']')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Check for typos in dashboard content', () => {
  4 |   test('dQABe_jUK_GrDChiQ3N2W_scenario_03', async ({ page }) => {
> 5 |     await expect(page.locator('[class=\'oxd-text oxd-text--p\']')).toHaveText('No typos or grammatical errors found');
    |                                                                    ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```