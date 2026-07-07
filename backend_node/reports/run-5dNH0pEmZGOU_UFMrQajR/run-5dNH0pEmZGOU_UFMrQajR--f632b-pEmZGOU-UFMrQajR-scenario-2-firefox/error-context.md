# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-5dNH0pEmZGOU_UFMrQajR\5dNH0pEmZGOU_UFMrQajR_scenario_2.spec.ts >> Verify color contrast for all text elements >> 5dNH0pEmZGOU_UFMrQajR_scenario_2
- Location: generated-tests\run-5dNH0pEmZGOU_UFMrQajR\5dNH0pEmZGOU_UFMrQajR_scenario_2.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('body *:not([aria-hidden=\'true\'])')
Expected: "Each element should have a contrast ratio greater than or equal to 4.5:1 with its parent"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('body *:not([aria-hidden=\'true\'])')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Verify color contrast for all text elements', () => {
  4 |   test('5dNH0pEmZGOU_UFMrQajR_scenario_2', async ({ page }) => {
> 5 |     await expect(page.locator('body *:not([aria-hidden=\'true\'])')).toHaveText('Each element should have a contrast ratio greater than or equal to 4.5:1 with its parent');
    |                                                                      ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```