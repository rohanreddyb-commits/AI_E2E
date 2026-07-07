# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-5dNH0pEmZGOU_UFMrQajR\5dNH0pEmZGOU_UFMrQajR_scenario_3.spec.ts >> Inspect homepage texts for typos and grammar >> 5dNH0pEmZGOU_UFMrQajR_scenario_3
- Location: generated-tests\run-5dNH0pEmZGOU_UFMrQajR\5dNH0pEmZGOU_UFMrQajR_scenario_3.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('.header-text, .footer-text, h1, p')
Expected: "All texts should be free of spelling and grammatical errors"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('.header-text, .footer-text, h1, p')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Inspect homepage texts for typos and grammar', () => {
  4 |   test('5dNH0pEmZGOU_UFMrQajR_scenario_3', async ({ page }) => {
> 5 |     await expect(page.locator('.header-text, .footer-text, h1, p')).toHaveText('All texts should be free of spelling and grammatical errors');
    |                                                                     ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```