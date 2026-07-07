# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-LZgtuA072A0Y0rcjZ2pgU\LZgtuA072A0Y0rcjZ2pgU_scenario_003.spec.ts >> Inspect texts for typos and grammar >> LZgtuA072A0Y0rcjZ2pgU_scenario_003
- Location: generated-tests\run-LZgtuA072A0Y0rcjZ2pgU\LZgtuA072A0Y0rcjZ2pgU_scenario_003.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('.product-name, .product-description, .button-text')
Expected: "Text should be free of typos and correct grammar"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('.product-name, .product-description, .button-text')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Inspect texts for typos and grammar', () => {
  4 |   test('LZgtuA072A0Y0rcjZ2pgU_scenario_003', async ({ page }) => {
> 5 |     await expect(page.locator('.product-name, .product-description, .button-text')).toHaveText('Text should be free of typos and correct grammar');
    |                                                                                     ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```