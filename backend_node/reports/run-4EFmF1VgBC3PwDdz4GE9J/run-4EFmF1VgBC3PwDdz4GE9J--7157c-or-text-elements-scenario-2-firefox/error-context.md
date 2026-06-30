# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-4EFmF1VgBC3PwDdz4GE9J\scenario_2.spec.ts >> Check color contrast for text elements >> scenario_2
- Location: generated-tests\run-4EFmF1VgBC3PwDdz4GE9J\scenario_2.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveAccessibleName(expected) failed

Locator: locator('.body-text')
Error: expected value must be a string or regular expression
Expected has type:  object
Expected has value: {"value": "Contrast ratio should be at least 4.5:1"}

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Check color contrast for text elements', () => {
  4 |   test('scenario_2', async ({ page }) => {
> 5 |     await expect(page.locator('.body-text')).toHaveAccessibleName({ value: 'Contrast ratio should be at least 4.5:1' });
    |                                              ^ Error: expect(locator).toHaveAccessibleName(expected) failed
  6 |   });
  7 | });
  8 | 
```