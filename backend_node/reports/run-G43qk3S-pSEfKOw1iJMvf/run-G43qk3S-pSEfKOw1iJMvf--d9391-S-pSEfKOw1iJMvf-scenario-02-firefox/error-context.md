# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-G43qk3S-pSEfKOw1iJMvf\G43qk3S-pSEfKOw1iJMvf_scenario_02.spec.ts >> Check color contrast and alignment of UI elements >> G43qk3S-pSEfKOw1iJMvf_scenario_02
- Location: generated-tests\run-G43qk3S-pSEfKOw1iJMvf\G43qk3S-pSEfKOw1iJMvf_scenario_02.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('#headline-text')
Expected: "Text should have sufficient contrast ratio"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('#headline-text')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Check color contrast and alignment of UI elements', () => {
  4 |   test('G43qk3S-pSEfKOw1iJMvf_scenario_02', async ({ page }) => {
> 5 |     await expect(page.locator('#headline-text')).toHaveText('Text should have sufficient contrast ratio');
    |                                                  ^ Error: expect(locator).toHaveText(expected) failed
  6 |     await expect(page.locator('.content-section')).toHaveText('Elements should be aligned properly');
  7 |   });
  8 | });
  9 | 
```