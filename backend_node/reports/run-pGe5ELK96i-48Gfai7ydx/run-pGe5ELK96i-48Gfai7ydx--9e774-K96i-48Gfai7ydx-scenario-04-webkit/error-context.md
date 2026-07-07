# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-pGe5ELK96i-48Gfai7ydx\pGe5ELK96i-48Gfai7ydx_scenario_04.spec.ts >> Validate the registration form on the 'Register' page >> pGe5ELK96i-48Gfai7ydx_scenario_04
- Location: generated-tests\run-pGe5ELK96i-48Gfai7ydx\pGe5ELK96i-48Gfai7ydx_scenario_04.spec.ts:4:7

# Error details

```
Error: page.goto: Protocol error (Playwright.navigate): Cannot navigate to invalid URL
Call log:
  - navigating to "/register", waiting until "load"

```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('Validate the registration form on the \'Register\' page', () => {
  4  |   test('pGe5ELK96i-48Gfai7ydx_scenario_04', async ({ page }) => {
> 5  |     await page.goto('/register');
     |                ^ Error: page.goto: Protocol error (Playwright.navigate): Cannot navigate to invalid URL
  6  |     await page.locator('[name=\'FirstName\']').fill('TestFirstName');
  7  |     await page.locator('[name=\'LastName\']').fill('TestLastName');
  8  |     await page.locator('[name=\'Email\']').fill('test@example.com');
  9  |     await page.locator('[name=\'Password\']').fill('TestPassword123');
  10 |     await page.locator('[name=\'register-button\']').click();
  11 |   });
  12 | });
  13 | 
```