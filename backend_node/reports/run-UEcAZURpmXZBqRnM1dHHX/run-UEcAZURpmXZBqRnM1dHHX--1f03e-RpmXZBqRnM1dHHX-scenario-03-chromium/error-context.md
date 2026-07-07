# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-UEcAZURpmXZBqRnM1dHHX\UEcAZURpmXZBqRnM1dHHX_scenario_03.spec.ts >> Inspect spelling errors in the video description >> UEcAZURpmXZBqRnM1dHHX_scenario_03
- Location: generated-tests\run-UEcAZURpmXZBqRnM1dHHX\UEcAZURpmXZBqRnM1dHHX_scenario_03.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('p[aria-label=\'Video description\']')
Expected: "Description text should be free of spelling and grammatical errors"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('p[aria-label=\'Video description\']')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Inspect spelling errors in the video description', () => {
  4 |   test('UEcAZURpmXZBqRnM1dHHX_scenario_03', async ({ page }) => {
> 5 |     await expect(page.locator('p[aria-label=\'Video description\']')).toHaveText('Description text should be free of spelling and grammatical errors');
    |                                                                       ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```