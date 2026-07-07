# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-w79yjwUNweP8_FIJteDHe\w79yjwUNweP8_FIJteDHe_scenario_2.spec.ts >> Check color contrast for main navigation links >> w79yjwUNweP8_FIJteDHe_scenario_2
- Location: generated-tests\run-w79yjwUNweP8_FIJteDHe\w79yjwUNweP8_FIJteDHe_scenario_2.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('.nav-menu a')
Expected: "Text should have sufficient contrast ratio"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('.nav-menu a')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Check color contrast for main navigation links', () => {
  4 |   test('w79yjwUNweP8_FIJteDHe_scenario_2', async ({ page }) => {
> 5 |     await expect(page.locator('.nav-menu a')).toHaveText('Text should have sufficient contrast ratio');
    |                                               ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```