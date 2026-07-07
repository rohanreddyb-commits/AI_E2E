# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-_zh09icsxilgGxmo6Rxqo\_zh09icsxilgGxmo6Rxqo_scenario_2.spec.ts >> Color Contrast and Alignment for Header >> _zh09icsxilgGxmo6Rxqo_scenario_2
- Location: generated-tests\run-_zh09icsxilgGxmo6Rxqo\_zh09icsxilgGxmo6Rxqo_scenario_2.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('#header')
Expected: "Header elements should have sufficient color contrast and be visually aligned"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('#header')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Color Contrast and Alignment for Header', () => {
  4 |   test('_zh09icsxilgGxmo6Rxqo_scenario_2', async ({ page }) => {
> 5 |     await expect(page.locator('#header')).toHaveText('Header elements should have sufficient color contrast and be visually aligned');
    |                                           ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```