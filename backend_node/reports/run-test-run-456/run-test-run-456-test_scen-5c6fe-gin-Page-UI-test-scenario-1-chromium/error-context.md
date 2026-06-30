# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-test-run-456\test_scenario_1.spec.ts >> Verify Login Page UI >> test_scenario_1
- Location: generated-tests\run-test-run-456\test_scenario_1.spec.ts:4:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('textbox', { name: 'Username' })
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for getByRole('textbox', { name: 'Username' })

```

```yaml
- heading "Example Domain" [level=1]
- paragraph: This domain is for use in documentation examples without needing permission. Avoid use in operations.
- paragraph:
  - link "Learn more":
    - /url: https://iana.org/domains/example
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('Verify Login Page UI', () => {
  4  |   test('test_scenario_1', async ({ page }) => {
  5  |     await page.goto('https://example.com/login');
> 6  |     expect(await page.getByRole('textbox', { name: 'Username' })).toBeVisible();
     |                                                                   ^ Error: expect(locator).toBeVisible() failed
  7  |     await page.getByRole('textbox', { name: 'Username' }).fill('admin');
  8  |     await page.getByRole('button', { name: 'Log in' }).click();
  9  |   });
  10 | });
  11 | 
```