# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-yQhHxyLYNOfZd5_XkIM1N\yQhHxyLYNOfZd5_XkIM1N_content_001.spec.ts >> Text and Label Inspection >> yQhHxyLYNOfZd5_XkIM1N_content_001
- Location: generated-tests\run-yQhHxyLYNOfZd5_XkIM1N\yQhHxyLYNOfZd5_XkIM1N_content_001.spec.ts:4:7

# Error details

```
TypeError: page.getByRole(...).toHaveText is not a function
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('Text and Label Inspection', () => {
  4  |   test('yQhHxyLYNOfZd5_XkIM1N_content_001', async ({ page }) => {
> 5  |     await page.getByRole('heading', { name: 'h1' }).toHaveText('');
     |                                                     ^ TypeError: page.getByRole(...).toHaveText is not a function
  6  |     await page.getByRole('heading', { name: 'h2' }).toHaveText('');
  7  |     await page.getByRole('paragraph').toHaveText('');
  8  |     await page.getByRole('link').toHaveAttribute('href');
  9  |     await page.locator('button').toHaveText('');
  10 |     await page.locator('.cta-button').toHaveText('');
  11 |   });
  12 | });
  13 | 
```