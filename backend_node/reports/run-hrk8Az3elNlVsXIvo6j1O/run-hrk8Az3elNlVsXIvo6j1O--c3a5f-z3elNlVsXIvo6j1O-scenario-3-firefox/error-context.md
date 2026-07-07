# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-hrk8Az3elNlVsXIvo6j1O\hrk8Az3elNlVsXIvo6j1O_scenario_3.spec.ts >> Inspect texts and labels for typos, spelling errors, and correct grammar on the dashboard page >> hrk8Az3elNlVsXIvo6j1O_scenario_3
- Location: generated-tests\run-hrk8Az3elNlVsXIvo6j1O\hrk8Az3elNlVsXIvo6j1O_scenario_3.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('.oxd-text')
Expected: "Text should be correct in spelling and grammar"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('.oxd-text')

```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Inspect texts and labels for typos, spelling errors, and correct grammar on the dashboard page', () => {
  4 |   test('hrk8Az3elNlVsXIvo6j1O_scenario_3', async ({ page }) => {
> 5 |     await expect(page.locator('.oxd-text')).toHaveText('Text should be correct in spelling and grammar');
    |                                             ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```