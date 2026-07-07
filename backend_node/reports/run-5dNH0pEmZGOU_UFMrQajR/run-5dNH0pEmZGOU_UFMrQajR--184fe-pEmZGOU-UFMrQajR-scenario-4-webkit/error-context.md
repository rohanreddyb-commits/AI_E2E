# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-5dNH0pEmZGOU_UFMrQajR\5dNH0pEmZGOU_UFMrQajR_scenario_4.spec.ts >> Validate login form operations >> 5dNH0pEmZGOU_UFMrQajR_scenario_4
- Location: generated-tests\run-5dNH0pEmZGOU_UFMrQajR\5dNH0pEmZGOU_UFMrQajR_scenario_4.spec.ts:4:7

# Error details

```
Error: page.goto: Protocol error (Playwright.navigate): Cannot navigate to invalid URL
Call log:
  - navigating to "#login-button", waiting until "load"

```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('Validate login form operations', () => {
  4  |   test('5dNH0pEmZGOU_UFMrQajR_scenario_4', async ({ page }) => {
> 5  |     await page.goto('#login-button');
     |                ^ Error: page.goto: Protocol error (Playwright.navigate): Cannot navigate to invalid URL
  6  |     await page.locator('#Email').fill('test@example.com');
  7  |     await page.locator('#Password').fill('password123');
  8  |     await page.locator('#login-button').click();
  9  |     await page.locator('#Email').fill('invaliduser@example.com');
  10 |     await page.locator('#Password').fill('wrongpassword');
  11 |     await page.locator('#login-button').click();
  12 |   });
  13 | });
  14 | 
```