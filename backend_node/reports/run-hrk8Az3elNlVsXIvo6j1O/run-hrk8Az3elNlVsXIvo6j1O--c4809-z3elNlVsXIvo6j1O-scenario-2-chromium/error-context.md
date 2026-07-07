# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-hrk8Az3elNlVsXIvo6j1O\hrk8Az3elNlVsXIvo6j1O_scenario_2.spec.ts >> Check color contrast on all elements on the dashboard page >> hrk8Az3elNlVsXIvo6j1O_scenario_2
- Location: generated-tests\run-hrk8Az3elNlVsXIvo6j1O\hrk8Az3elNlVsXIvo6j1O_scenario_2.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator:  locator(':root')
Expected: "Text should have a minimum contrast ratio of 4.5:1 with the background"
Received: ""
Timeout:  5000ms

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator(':root')
    10 × locator resolved to <html>…</html>
       - unexpected value ""

```

```yaml
- document
```

# Test source

```ts
  1 | import { test, expect } from '@playwright/test';
  2 | 
  3 | test.describe('Check color contrast on all elements on the dashboard page', () => {
  4 |   test('hrk8Az3elNlVsXIvo6j1O_scenario_2', async ({ page }) => {
> 5 |     await expect(page.locator(':root')).toHaveText('Text should have a minimum contrast ratio of 4.5:1 with the background');
    |                                         ^ Error: expect(locator).toHaveText(expected) failed
  6 |   });
  7 | });
  8 | 
```