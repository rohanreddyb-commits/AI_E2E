# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-VBaBVlPl8bZLI92PT-5Bf\VBaBVlPl8bZLI92PT-5Bf_scenario_02.spec.ts >> Color Contrast and Alignment Check >> VBaBVlPl8bZLI92PT-5Bf_scenario_02
- Location: generated-tests\run-VBaBVlPl8bZLI92PT-5Bf\VBaBVlPl8bZLI92PT-5Bf_scenario_02.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('[data-test=\'menu-interface\']')
Expected: "color contrast ratio is at least 4.5:1"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('[data-test=\'menu-interface\']')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Color Contrast and Alignment Check', () => {
  4 |   test('VBaBVlPl8bZLI92PT-5Bf_scenario_02', async ({ page }) => {
> 5 |     await expect(page.locator('[data-test=\'menu-interface\']')).toHaveText('color contrast ratio is at least 4.5:1');
    |                                                                  ^ Error: expect(locator).toHaveText(expected) failed
  6 |     await expect(page.locator('.oxd-layout-header')).toHaveText('elements are aligned properly');
  7 |   });
  8 | });
  9 | 
```