# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-wWNEMGgUol10EhuYU4fkq\wWNEMGgUol10EhuYU4fkq_scenario_5.spec.ts >> Validate navigation to the 'Dashboard' page from other pages in the application >> wWNEMGgUol10EhuYU4fkq_scenario_5
- Location: generated-tests\run-wWNEMGgUol10EhuYU4fkq\wWNEMGgUol10EhuYU4fkq_scenario_5.spec.ts:4:7

# Error details

```
Error: page.goto: Protocol error (Page.navigate): Invalid url: "/web/index.php/dashboard/index"
Call log:
  - navigating to "/web/index.php/dashboard/index", waiting until "load"

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Validate navigation to the \'Dashboard\' page from other pages in the application', () => {
  4 |   test('wWNEMGgUol10EhuYU4fkq_scenario_5', async ({ page }) => {
> 5 |     await page.goto('/web/index.php/dashboard/index');
    |                ^ Error: page.goto: Protocol error (Page.navigate): Invalid url: "/web/index.php/dashboard/index"
  6 |   });
  7 | });
  8 | 
```