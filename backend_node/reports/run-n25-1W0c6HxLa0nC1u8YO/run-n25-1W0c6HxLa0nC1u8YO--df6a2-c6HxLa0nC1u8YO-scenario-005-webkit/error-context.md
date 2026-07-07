# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-n25-1W0c6HxLa0nC1u8YO\n25-1W0c6HxLa0nC1u8YO_scenario_005.spec.ts >> Test navigation from login page to home page >> n25-1W0c6HxLa0nC1u8YO_scenario_005
- Location: generated-tests\run-n25-1W0c6HxLa0nC1u8YO\n25-1W0c6HxLa0nC1u8YO_scenario_005.spec.ts:4:7

# Error details

```
Error: page.goto: Protocol error (Playwright.navigate): Cannot navigate to invalid URL
Call log:
  - navigating to "#loginBtn", waiting until "load"

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Test navigation from login page to home page', () => {
  4 |   test('n25-1W0c6HxLa0nC1u8YO_scenario_005', async ({ page }) => {
> 5 |     await page.goto('#loginBtn');
    |                ^ Error: page.goto: Protocol error (Playwright.navigate): Cannot navigate to invalid URL
  6 |   });
  7 | });
  8 | 
```