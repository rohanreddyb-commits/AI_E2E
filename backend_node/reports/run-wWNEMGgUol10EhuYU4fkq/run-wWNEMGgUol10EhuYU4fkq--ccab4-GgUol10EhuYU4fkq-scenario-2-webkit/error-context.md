# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-wWNEMGgUol10EhuYU4fkq\wWNEMGgUol10EhuYU4fkq_scenario_2.spec.ts >> Verify color contrast and alignment for elements on the dashboard page >> wWNEMGgUol10EhuYU4fkq_scenario_2
- Location: generated-tests\run-wWNEMGgUol10EhuYU4fkq\wWNEMGgUol10EhuYU4fkq_scenario_2.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('.oxd-text, .oxd-button, [role=\'button\']')
Expected: "All text and button elements should have a color contrast ratio of at least 4.5:1"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('.oxd-text, .oxd-button, [role=\'button\']')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Verify color contrast and alignment for elements on the dashboard page', () => {
  4 |   test('wWNEMGgUol10EhuYU4fkq_scenario_2', async ({ page }) => {
> 5 |     await expect(page.locator('.oxd-text, .oxd-button, [role=\'button\']')).toHaveText('All text and button elements should have a color contrast ratio of at least 4.5:1');
    |                                                                             ^ Error: expect(locator).toHaveText(expected) failed
  6 |     await expect(page.locator('[role=\'navigation\'] *')).toHaveText('All navigation-related elements should be visually aligned properly');
  7 |   });
  8 | });
  9 | 
```