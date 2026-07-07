# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-R6hqQ7I-b9KtTlymqmQMD\R6hqQ7I-b9KtTlymqmQMD_scenario_02.spec.ts >> Color Contrast and Alignment for Elements >> R6hqQ7I-b9KtTlymqmQMD_scenario_02
- Location: generated-tests\run-R6hqQ7I-b9KtTlymqmQMD\R6hqQ7I-b9KtTlymqmQMD_scenario_02.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: getByText('body')
Expected: "All text should have proper color contrast ratios. All elements should be aligned properly."
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for getByText('body')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Color Contrast and Alignment for Elements', () => {
  4 |   test('R6hqQ7I-b9KtTlymqmQMD_scenario_02', async ({ page }) => {
> 5 |     await expect(page.getByText('body')).toHaveText('All text should have proper color contrast ratios. All elements should be aligned properly.');
    |                                          ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```