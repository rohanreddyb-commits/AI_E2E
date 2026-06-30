# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-4EFmF1VgBC3PwDdz4GE9J\scenario_3.spec.ts >> Inspect page texts for typos and grammar >> scenario_3
- Location: generated-tests\run-4EFmF1VgBC3PwDdz4GE9J\scenario_3.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('.page-header, .main-content, .call-to-action')
Error: expected value must be a string or regular expression
Expected has type:  object
Expected has value: {"exact": true, "ignoreCase": true}

```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('Inspect page texts for typos and grammar', () => {
  4  |   test('scenario_3', async ({ page }) => {
> 5  |     await expect(page.locator('.page-header, .main-content, .call-to-action')).toHaveText({
     |                                                                                ^ Error: expect(locator).toHaveText(expected) failed
  6  |         exact: true,
  7  |         ignoreCase: true
  8  |     });
  9  |   });
  10 | });
  11 | 
```