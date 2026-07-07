# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-FGw3zS-AdNquc5DinsLp6\FGw3zS-AdNquc5DinsLp6_scenario_03.spec.ts >> Texts for Dashboard Elements >> FGw3zS-AdNquc5DinsLp6_scenario_03
- Location: generated-tests\run-FGw3zS-AdNquc5DinsLp6\FGw3zS-AdNquc5DinsLp6_scenario_03.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('.oxd-text--h5')
Expected: "Dashboard title should be free of errors"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('.oxd-text--h5')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Texts for Dashboard Elements', () => {
  4 |   test('FGw3zS-AdNquc5DinsLp6_scenario_03', async ({ page }) => {
> 5 |     await expect(page.locator('.oxd-text--h5')).toHaveText('Dashboard title should be free of errors');
    |                                                 ^ Error: expect(locator).toHaveText(expected) failed
  6 |     await expect(page.locator('.oxd-text--label')).toHaveText('All labels on the dashboard should have correct grammar and no typos');
  7 |   });
  8 | });
  9 | 
```