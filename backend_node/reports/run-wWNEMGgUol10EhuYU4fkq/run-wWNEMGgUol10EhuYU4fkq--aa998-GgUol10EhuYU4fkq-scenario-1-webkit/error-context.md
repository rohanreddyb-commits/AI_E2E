# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-wWNEMGgUol10EhuYU4fkq\wWNEMGgUol10EhuYU4fkq_scenario_1.spec.ts >> Verify touch targets for navigation buttons are large enough >> wWNEMGgUol10EhuYU4fkq_scenario_1
- Location: generated-tests\run-wWNEMGgUol10EhuYU4fkq\wWNEMGgUol10EhuYU4fkq_scenario_1.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('[role=\'navigation\'] button')
Expected: "All buttons should have a size of at least 44x44px"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('[role=\'navigation\'] button')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Verify touch targets for navigation buttons are large enough', () => {
  4 |   test('wWNEMGgUol10EhuYU4fkq_scenario_1', async ({ page }) => {
> 5 |     await expect(page.locator('[role=\'navigation\'] button')).toHaveText('All buttons should have a size of at least 44x44px');
    |                                                                ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```