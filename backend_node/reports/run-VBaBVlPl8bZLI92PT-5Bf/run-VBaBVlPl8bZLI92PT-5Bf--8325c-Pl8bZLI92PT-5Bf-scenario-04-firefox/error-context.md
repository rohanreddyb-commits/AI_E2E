# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-VBaBVlPl8bZLI92PT-5Bf\VBaBVlPl8bZLI92PT-5Bf_scenario_04.spec.ts >> Dashboard Page Initialization >> VBaBVlPl8bZLI92PT-5Bf_scenario_04
- Location: generated-tests\run-VBaBVlPl8bZLI92PT-5Bf\VBaBVlPl8bZLI92PT-5Bf_scenario_04.spec.ts:4:7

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
  3 | test.describe('Dashboard Page Initialization', () => {
  4 |   test('VBaBVlPl8bZLI92PT-5Bf_scenario_04', async ({ page }) => {
> 5 |     await page.goto('/web/index.php/dashboard/index');
    |                ^ Error: page.goto: Protocol error (Page.navigate): Invalid url: "/web/index.php/dashboard/index"
  6 |     await expect(page.locator('[data-test=\'dashboard-title\']')).toHaveText('title is \'Dashboard\'');
  7 |   });
  8 | });
  9 | 
```