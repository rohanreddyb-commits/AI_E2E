# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-71XP7YybYw0kEae0Fjvt3\71XP7YybYw0kEae0Fjvt3_scenario_05.spec.ts >> Validate Navigation from Homepage to Video Details Page >> 71XP7YybYw0kEae0Fjvt3_scenario_05
- Location: generated-tests\run-71XP7YybYw0kEae0Fjvt3\71XP7YybYw0kEae0Fjvt3_scenario_05.spec.ts:4:7

# Error details

```
Error: locator.click: Target page, context or browser has been closed
Call log:
  - waiting for locator('.video-title')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Validate Navigation from Homepage to Video Details Page', () => {
  4 |   test('71XP7YybYw0kEae0Fjvt3_scenario_05', async ({ page }) => {
> 5 |     await page.locator('.video-title').click();
    |                                        ^ Error: locator.click: Target page, context or browser has been closed
  6 |   });
  7 | });
  8 | 
```