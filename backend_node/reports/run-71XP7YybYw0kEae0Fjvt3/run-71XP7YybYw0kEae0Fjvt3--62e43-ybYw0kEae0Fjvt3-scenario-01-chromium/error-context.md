# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-71XP7YybYw0kEae0Fjvt3\71XP7YybYw0kEae0Fjvt3_scenario_01.spec.ts >> Touch Target Size for Search Button >> 71XP7YybYw0kEae0Fjvt3_scenario_01
- Location: generated-tests\run-71XP7YybYw0kEae0Fjvt3\71XP7YybYw0kEae0Fjvt3_scenario_01.spec.ts:4:7

# Error details

```
Error: page.goto: Protocol error (Page.navigate): Cannot navigate to invalid URL
Call log:
  - navigating to "#search-icon", waiting until "load"

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Touch Target Size for Search Button', () => {
  4 |   test('71XP7YybYw0kEae0Fjvt3_scenario_01', async ({ page }) => {
> 5 |     await page.goto('#search-icon');
    |                ^ Error: page.goto: Protocol error (Page.navigate): Cannot navigate to invalid URL
  6 |   });
  7 | });
  8 | 
```