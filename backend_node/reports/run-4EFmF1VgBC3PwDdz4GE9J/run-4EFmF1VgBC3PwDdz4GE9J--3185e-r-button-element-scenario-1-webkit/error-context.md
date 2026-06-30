# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-4EFmF1VgBC3PwDdz4GE9J\scenario_1.spec.ts >> Verify touch target size for button element >> scenario_1
- Location: generated-tests\run-4EFmF1VgBC3PwDdz4GE9J\scenario_1.spec.ts:4:7

# Error details

```
TypeError: (0 , _test.expect)(...).toBeAbove is not a function
```

```
Error: page.goto: Protocol error (Playwright.navigate): Cannot navigate to invalid URL
Call log:
  - navigating to "/", waiting until "load"

```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('Verify touch target size for button element', () => {
  4  |   test('scenario_1', async ({ page }) => {
> 5  |     page.goto('/')
     |          ^ Error: page.goto: Protocol error (Playwright.navigate): Cannot navigate to invalid URL
  6  |     const button = page.locator('.primary-button')
  7  |     expect(button.boundingBox()).toBeAbove({ width: 44, height: 44 })
  8  |   });
  9  | });
  10 | 
```