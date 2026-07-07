# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-n25-1W0c6HxLa0nC1u8YO\n25-1W0c6HxLa0nC1u8YO_scenario_003.spec.ts >> Check login page texts for typos and grammar >> n25-1W0c6HxLa0nC1u8YO_scenario_003
- Location: generated-tests\run-n25-1W0c6HxLa0nC1u8YO\n25-1W0c6HxLa0nC1u8YO_scenario_003.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('#loginBtn, #usernameLabel, #passwordLabel')
Expected: "Texts must be free of typos and correct grammar"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('#loginBtn, #usernameLabel, #passwordLabel')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Check login page texts for typos and grammar', () => {
  4 |   test('n25-1W0c6HxLa0nC1u8YO_scenario_003', async ({ page }) => {
> 5 |     await expect(page.locator('#loginBtn, #usernameLabel, #passwordLabel')).toHaveText('Texts must be free of typos and correct grammar');
    |                                                                             ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```