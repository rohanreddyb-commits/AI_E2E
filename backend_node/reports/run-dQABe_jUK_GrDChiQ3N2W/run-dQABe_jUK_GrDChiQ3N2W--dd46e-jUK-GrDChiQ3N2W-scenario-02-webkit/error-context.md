# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-dQABe_jUK_GrDChiQ3N2W\dQABe_jUK_GrDChiQ3N2W_scenario_02.spec.ts >> Check color contrast for dashboard elements >> dQABe_jUK_GrDChiQ3N2W_scenario_02
- Location: generated-tests\run-dQABe_jUK_GrDChiQ3N2W\dQABe_jUK_GrDChiQ3N2W_scenario_02.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('[style*=\'color: #000000;\'] [style*=\'background-color: #ffffff;\']')
Expected: "Contrast ratio >= 4.5:1"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('[style*=\'color: #000000;\'] [style*=\'background-color: #ffffff;\']')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Check color contrast for dashboard elements', () => {
  4 |   test('dQABe_jUK_GrDChiQ3N2W_scenario_02', async ({ page }) => {
> 5 |     await expect(page.locator('[style*=\'color: #000000;\'] [style*=\'background-color: #ffffff;\']')).toHaveText('Contrast ratio >= 4.5:1');
    |                                                                                                        ^ Error: expect(locator).toHaveText(expected) failed
  6 |     await expect(page.locator('[style*=\'color: #ffffff;\'] [style*=\'background-color: #000000;\']')).toHaveText('Contrast ratio >= 3:1');
  7 |   });
  8 | });
  9 | 
```