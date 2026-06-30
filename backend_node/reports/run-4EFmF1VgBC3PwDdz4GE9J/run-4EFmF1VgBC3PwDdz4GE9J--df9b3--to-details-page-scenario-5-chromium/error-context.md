# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-4EFmF1VgBC3PwDdz4GE9J\scenario_5.spec.ts >> Test navigation to details page >> scenario_5
- Location: generated-tests\run-4EFmF1VgBC3PwDdz4GE9J\scenario_5.spec.ts:4:7

# Error details

```
Error: expect(page).toHaveURL(expected) failed

Expected: "/details"
Received: ""

Call log:
  - Expect "toHaveURL" with timeout 5000ms

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Test navigation to details page', () => {
  4 |   test('scenario_5', async ({ page }) => {
  5 |     page.getByRole("link", { selector: ".details-link" }).click();
> 6 |     expect(page).toHaveURL("/details");
    |                  ^ Error: expect(page).toHaveURL(expected) failed
  7 |   });
  8 | });
  9 | 
```