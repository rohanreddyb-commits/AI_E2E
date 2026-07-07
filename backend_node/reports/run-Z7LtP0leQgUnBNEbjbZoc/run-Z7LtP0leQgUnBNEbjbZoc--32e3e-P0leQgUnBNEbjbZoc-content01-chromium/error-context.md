# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-Z7LtP0leQgUnBNEbjbZoc\Z7LtP0leQgUnBNEbjbZoc_content01.spec.ts >> Spelling Errors in Header >> Z7LtP0leQgUnBNEbjbZoc_content01
- Location: generated-tests\run-Z7LtP0leQgUnBNEbjbZoc\Z7LtP0leQgUnBNEbjbZoc_content01.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('[id=\'header-logo-link\']')
Expected: "Header text should be 'Demo Webshop', not 'Demowebshop'"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('[id=\'header-logo-link\']')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Spelling Errors in Header', () => {
  4 |   test('Z7LtP0leQgUnBNEbjbZoc_content01', async ({ page }) => {
> 5 |     await expect(page.locator('[id=\'header-logo-link\']')).toHaveText('Header text should be \'Demo Webshop\', not \'Demowebshop\'');
    |                                                             ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```