# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-w79yjwUNweP8_FIJteDHe\w79yjwUNweP8_FIJteDHe_scenario_6.spec.ts >> Validate session preservation across pages >> w79yjwUNweP8_FIJteDHe_scenario_6
- Location: generated-tests\run-w79yjwUNweP8_FIJteDHe\w79yjwUNweP8_FIJteDHe_scenario_6.spec.ts:4:7

# Error details

```
Error: page.goto: Protocol error (Playwright.navigate): Cannot navigate to invalid URL
Call log:
  - navigating to "/products", waiting until "load"

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Validate session preservation across pages', () => {
  4 |   test('w79yjwUNweP8_FIJteDHe_scenario_6', async ({ page }) => {
> 5 |     await page.goto('/products');
    |                ^ Error: page.goto: Protocol error (Playwright.navigate): Cannot navigate to invalid URL
  6 |     await expect(page.locator('.product-list-item a')).toHaveText('User should see relevant products based on their session data');
  7 |   });
  8 | });
  9 | 
```