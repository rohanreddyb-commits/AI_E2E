# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-5dNH0pEmZGOU_UFMrQajR\5dNH0pEmZGOU_UFMrQajR_scenario_5.spec.ts >> Test navigation from home to product detail page >> 5dNH0pEmZGOU_UFMrQajR_scenario_5
- Location: generated-tests\run-5dNH0pEmZGOU_UFMrQajR\5dNH0pEmZGOU_UFMrQajR_scenario_5.spec.ts:4:7

# Error details

```
Error: page.goto: Protocol error (Page.navigate): Invalid url: "#products a:nth-child(1)"
Call log:
  - navigating to "#products a:nth-child(1)", waiting until "load"

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Test navigation from home to product detail page', () => {
  4 |   test('5dNH0pEmZGOU_UFMrQajR_scenario_5', async ({ page }) => {
> 5 |     await page.goto('#products a:nth-child(1)');
    |                ^ Error: page.goto: Protocol error (Page.navigate): Invalid url: "#products a:nth-child(1)"
  6 |     await page.locator('#products a:nth-child(1)').click();
  7 |   });
  8 | });
  9 | 
```