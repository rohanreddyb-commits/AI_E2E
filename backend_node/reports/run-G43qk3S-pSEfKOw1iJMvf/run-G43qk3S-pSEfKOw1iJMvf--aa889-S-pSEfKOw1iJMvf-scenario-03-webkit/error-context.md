# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-G43qk3S-pSEfKOw1iJMvf\G43qk3S-pSEfKOw1iJMvf_scenario_03.spec.ts >> Inspect page text for content errors >> G43qk3S-pSEfKOw1iJMvf_scenario_03
- Location: generated-tests\run-G43qk3S-pSEfKOw1iJMvf\G43qk3S-pSEfKOw1iJMvf_scenario_03.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('.cta-button')
Expected: "CTA text should be clear and descriptive"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('.cta-button')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Inspect page text for content errors', () => {
  4 |   test('G43qk3S-pSEfKOw1iJMvf_scenario_03', async ({ page }) => {
> 5 |     await expect(page.locator('.cta-button')).toHaveText('CTA text should be clear and descriptive');
    |                                               ^ Error: expect(locator).toHaveText(expected) failed
  6 |     await expect(page.locator('#content-description')).toHaveText('Text content should have no grammatical errors or typos');
  7 |   });
  8 | });
  9 | 
```