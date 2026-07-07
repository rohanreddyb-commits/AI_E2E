# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-wWNEMGgUol10EhuYU4fkq\wWNEMGgUol10EhuYU4fkq_scenario_4.spec.ts >> Validate form operations on the dashboard page >> wWNEMGgUol10EhuYU4fkq_scenario_4
- Location: generated-tests\run-wWNEMGgUol10EhuYU4fkq\wWNEMGgUol10EhuYU4fkq_scenario_4.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('[role=\'form\']')
Expected: "Forms should display appropriate validation messages for incorrect input"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('[role=\'form\']')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Validate form operations on the dashboard page', () => {
  4 |   test('wWNEMGgUol10EhuYU4fkq_scenario_4', async ({ page }) => {
> 5 |     await expect(page.locator('[role=\'form\']')).toHaveText('Forms should display appropriate validation messages for incorrect input');
    |                                                   ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```