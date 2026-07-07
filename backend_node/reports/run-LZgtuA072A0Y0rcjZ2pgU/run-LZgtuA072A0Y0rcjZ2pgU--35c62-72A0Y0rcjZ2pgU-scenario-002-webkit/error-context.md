# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-LZgtuA072A0Y0rcjZ2pgU\LZgtuA072A0Y0rcjZ2pgU_scenario_002.spec.ts >> Check color contrast and alignment >> LZgtuA072A0Y0rcjZ2pgU_scenario_002
- Location: generated-tests\run-LZgtuA072A0Y0rcjZ2pgU\LZgtuA072A0Y0rcjZ2pgU_scenario_002.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('.header, .content, .footer')
Expected: "Color contrast should be sufficient and visual alignment is correct"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('.header, .content, .footer')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Check color contrast and alignment', () => {
  4 |   test('LZgtuA072A0Y0rcjZ2pgU_scenario_002', async ({ page }) => {
> 5 |     await expect(page.locator('.header, .content, .footer')).toHaveText('Color contrast should be sufficient and visual alignment is correct');
    |                                                              ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```