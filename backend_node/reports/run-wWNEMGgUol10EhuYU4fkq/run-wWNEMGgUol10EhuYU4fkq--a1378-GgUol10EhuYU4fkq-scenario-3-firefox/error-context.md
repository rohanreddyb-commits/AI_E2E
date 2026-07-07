# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-wWNEMGgUol10EhuYU4fkq\wWNEMGgUol10EhuYU4fkq_scenario_3.spec.ts >> Inspect texts and labels for spelling errors on the dashboard page >> wWNEMGgUol10EhuYU4fkq_scenario_3
- Location: generated-tests\run-wWNEMGgUol10EhuYU4fkq\wWNEMGgUol10EhuYU4fkq_scenario_3.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('.oxd-text, .oxd-input-group label, [role=\'button\']')
Expected: "All texts and labels should be free from typos and grammatical errors"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('.oxd-text, .oxd-input-group label, [role=\'button\']')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Inspect texts and labels for spelling errors on the dashboard page', () => {
  4 |   test('wWNEMGgUol10EhuYU4fkq_scenario_3', async ({ page }) => {
> 5 |     await expect(page.locator('.oxd-text, .oxd-input-group label, [role=\'button\']')).toHaveText('All texts and labels should be free from typos and grammatical errors');
    |                                                                                        ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```