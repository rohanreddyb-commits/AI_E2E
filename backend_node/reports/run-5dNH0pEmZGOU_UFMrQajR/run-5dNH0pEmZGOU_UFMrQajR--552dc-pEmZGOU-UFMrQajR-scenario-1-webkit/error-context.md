# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-5dNH0pEmZGOU_UFMrQajR\5dNH0pEmZGOU_UFMrQajR_scenario_1.spec.ts >> Verify touch target size for navigation elements >> 5dNH0pEmZGOU_UFMrQajR_scenario_1
- Location: generated-tests\run-5dNH0pEmZGOU_UFMrQajR\5dNH0pEmZGOU_UFMrQajR_scenario_1.spec.ts:4:7

# Error details

```
Error: page.goto: Protocol error (Playwright.navigate): Cannot navigate to invalid URL
Call log:
  - navigating to "#nav-container a", waiting until "load"

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Verify touch target size for navigation elements', () => {
  4 |   test('5dNH0pEmZGOU_UFMrQajR_scenario_1', async ({ page }) => {
> 5 |     await page.goto('#nav-container a');
    |                ^ Error: page.goto: Protocol error (Playwright.navigate): Cannot navigate to invalid URL
  6 |   });
  7 | });
  8 | 
```