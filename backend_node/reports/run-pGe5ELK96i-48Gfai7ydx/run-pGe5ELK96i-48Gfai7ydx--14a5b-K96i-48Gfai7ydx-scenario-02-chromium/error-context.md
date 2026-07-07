# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-pGe5ELK96i-48Gfai7ydx\pGe5ELK96i-48Gfai7ydx_scenario_02.spec.ts >> Check color contrast and alignment for elements on the home page >> pGe5ELK96i-48Gfai7ydx_scenario_02
- Location: generated-tests\run-pGe5ELK96i-48Gfai7ydx\pGe5ELK96i-48Gfai7ydx_scenario_02.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('.header')
Expected: "Text should have sufficient contrast against its background"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('.header')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Check color contrast and alignment for elements on the home page', () => {
  4 |   test('pGe5ELK96i-48Gfai7ydx_scenario_02', async ({ page }) => {
> 5 |     await expect(page.locator('.header')).toHaveText('Text should have sufficient contrast against its background');
    |                                           ^ Error: expect(locator).toHaveText(expected) failed
  6 |     await expect(page.locator('.nav-bar')).toHaveText('Elements should be aligned properly without overlapping');
  7 |   });
  8 | });
  9 | 
```