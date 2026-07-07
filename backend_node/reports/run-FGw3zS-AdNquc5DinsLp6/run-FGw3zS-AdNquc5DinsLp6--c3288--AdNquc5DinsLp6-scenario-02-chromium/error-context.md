# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-FGw3zS-AdNquc5DinsLp6\FGw3zS-AdNquc5DinsLp6_scenario_02.spec.ts >> Color Contrast for Dashboard Elements >> FGw3zS-AdNquc5DinsLp6_scenario_02
- Location: generated-tests\run-FGw3zS-AdNquc5DinsLp6\FGw3zS-AdNquc5DinsLp6_scenario_02.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('.oxd-text--h6')
Expected: "Text should have sufficient color contrast"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('.oxd-text--h6')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Color Contrast for Dashboard Elements', () => {
  4 |   test('FGw3zS-AdNquc5DinsLp6_scenario_02', async ({ page }) => {
> 5 |     await expect(page.locator('.oxd-text--h6')).toHaveText('Text should have sufficient color contrast');
    |                                                 ^ Error: expect(locator).toHaveText(expected) failed
  6 |     await expect(page.locator('.oxd-button')).toHaveText('Button text and background should provide adequate visual distinction');
  7 |   });
  8 | });
  9 | 
```