# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-pGe5ELK96i-48Gfai7ydx\pGe5ELK96i-48Gfai7ydx_scenario_01.spec.ts >> Verify touch target sizes for navigation elements >> pGe5ELK96i-48Gfai7ydx_scenario_01
- Location: generated-tests\run-pGe5ELK96i-48Gfai7ydx\pGe5ELK96i-48Gfai7ydx_scenario_01.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('[data-test*=\'nav-link\']')
Expected: "Touch target should be at least 44x44px"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('[data-test*=\'nav-link\']')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Verify touch target sizes for navigation elements', () => {
  4 |   test('pGe5ELK96i-48Gfai7ydx_scenario_01', async ({ page }) => {
> 5 |     await expect(page.locator('[data-test*=\'nav-link\']')).toHaveText('Touch target should be at least 44x44px');
    |                                                             ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```