# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-VBaBVlPl8bZLI92PT-5Bf\VBaBVlPl8bZLI92PT-5Bf_scenario_03.spec.ts >> Text and Label Inspection >> VBaBVlPl8bZLI92PT-5Bf_scenario_03
- Location: generated-tests\run-VBaBVlPl8bZLI92PT-5Bf\VBaBVlPl8bZLI92PT-5Bf_scenario_03.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('[data-test=\'dashboard-title\']')
Expected: "text is spelled correctly and grammatically accurate"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('[data-test=\'dashboard-title\']')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Text and Label Inspection', () => {
  4 |   test('VBaBVlPl8bZLI92PT-5Bf_scenario_03', async ({ page }) => {
> 5 |     await expect(page.locator('[data-test=\'dashboard-title\']')).toHaveText('text is spelled correctly and grammatically accurate');
    |                                                                   ^ Error: expect(locator).toHaveText(expected) failed
  6 |     await expect(page.locator('.oxd-topbar-header-title')).toHaveText('all texts are free of typos');
  7 |   });
  8 | });
  9 | 
```