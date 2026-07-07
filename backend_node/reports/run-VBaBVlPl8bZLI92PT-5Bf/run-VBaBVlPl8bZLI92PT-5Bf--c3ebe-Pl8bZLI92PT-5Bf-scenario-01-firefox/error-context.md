# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-VBaBVlPl8bZLI92PT-5Bf\VBaBVlPl8bZLI92PT-5Bf_scenario_01.spec.ts >> Touch Target Size Verification >> VBaBVlPl8bZLI92PT-5Bf_scenario_01
- Location: generated-tests\run-VBaBVlPl8bZLI92PT-5Bf\VBaBVlPl8bZLI92PT-5Bf_scenario_01.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('[data-test=\'admin\']')
Expected: "element has a touch target area of at least 44x44px"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('[data-test=\'admin\']')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Touch Target Size Verification', () => {
  4 |   test('VBaBVlPl8bZLI92PT-5Bf_scenario_01', async ({ page }) => {
> 5 |     await expect(page.locator('[data-test=\'admin\']')).toHaveText('element has a touch target area of at least 44x44px');
    |                                                         ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```