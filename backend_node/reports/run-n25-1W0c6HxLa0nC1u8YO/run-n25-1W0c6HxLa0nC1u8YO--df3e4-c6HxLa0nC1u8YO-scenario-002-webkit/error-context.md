# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-n25-1W0c6HxLa0nC1u8YO\n25-1W0c6HxLa0nC1u8YO_scenario_002.spec.ts >> Verify color contrast on login page >> n25-1W0c6HxLa0nC1u8YO_scenario_002
- Location: generated-tests\run-n25-1W0c6HxLa0nC1u8YO\n25-1W0c6HxLa0nC1u8YO_scenario_002.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('#loginBtn, #username, #password')
Expected: "Color contrast ratio must be at least 4.5:1 for normal text and 3:1 for large text"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('#loginBtn, #username, #password')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Verify color contrast on login page', () => {
  4 |   test('n25-1W0c6HxLa0nC1u8YO_scenario_002', async ({ page }) => {
> 5 |     await expect(page.locator('#loginBtn, #username, #password')).toHaveText('Color contrast ratio must be at least 4.5:1 for normal text and 3:1 for large text');
    |                                                                   ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```