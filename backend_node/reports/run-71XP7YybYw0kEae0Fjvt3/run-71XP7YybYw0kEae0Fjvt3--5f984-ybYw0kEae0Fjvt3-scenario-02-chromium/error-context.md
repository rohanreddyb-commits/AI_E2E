# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-71XP7YybYw0kEae0Fjvt3\71XP7YybYw0kEae0Fjvt3_scenario_02.spec.ts >> Color Contrast for Subscribe Button >> 71XP7YybYw0kEae0Fjvt3_scenario_02
- Location: generated-tests\run-71XP7YybYw0kEae0Fjvt3\71XP7YybYw0kEae0Fjvt3_scenario_02.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('.subscribe-button')
Expected: "color contrast ratio is at least 4.5:1"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('.subscribe-button')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Color Contrast for Subscribe Button', () => {
  4 |   test('71XP7YybYw0kEae0Fjvt3_scenario_02', async ({ page }) => {
> 5 |     await expect(page.locator('.subscribe-button')).toHaveText('color contrast ratio is at least 4.5:1');
    |                                                     ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```