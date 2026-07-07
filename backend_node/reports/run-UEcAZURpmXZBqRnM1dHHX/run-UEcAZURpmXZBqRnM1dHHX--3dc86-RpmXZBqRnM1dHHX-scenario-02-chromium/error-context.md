# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-UEcAZURpmXZBqRnM1dHHX\UEcAZURpmXZBqRnM1dHHX_scenario_02.spec.ts >> Check color contrast and alignment for video titles >> UEcAZURpmXZBqRnM1dHHX_scenario_02
- Location: generated-tests\run-UEcAZURpmXZBqRnM1dHHX\UEcAZURpmXZBqRnM1dHHX_scenario_02.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('h1[aria-label=\'Video title\']')
Expected: "Text should have sufficient contrast and be well-aligned"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('h1[aria-label=\'Video title\']')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Check color contrast and alignment for video titles', () => {
  4 |   test('UEcAZURpmXZBqRnM1dHHX_scenario_02', async ({ page }) => {
> 5 |     await expect(page.locator('h1[aria-label=\'Video title\']')).toHaveText('Text should have sufficient contrast and be well-aligned');
    |                                                                  ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```