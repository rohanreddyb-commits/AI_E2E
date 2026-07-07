# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-71XP7YybYw0kEae0Fjvt3\71XP7YybYw0kEae0Fjvt3_scenario_04.spec.ts >> Verify Search Form Submission >> 71XP7YybYw0kEae0Fjvt3_scenario_04
- Location: generated-tests\run-71XP7YybYw0kEae0Fjvt3\71XP7YybYw0kEae0Fjvt3_scenario_04.spec.ts:4:7

# Error details

```
Error: locator.click: Target page, context or browser has been closed
Call log:
  - waiting for locator('#search-icon')

```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('Verify Search Form Submission', () => {
  4  |   test('71XP7YybYw0kEae0Fjvt3_scenario_04', async ({ page }) => {
> 5  |     await page.locator('#search-icon').click();
     |                                        ^ Error: locator.click: Target page, context or browser has been closed
  6  |     await page.locator('.search-bar input').fill('QA testing');
  7  |     // Custom action: submit on .search-bar form
  8  |   });
  9  | });
  10 | 
```