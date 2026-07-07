# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-yQhHxyLYNOfZd5_XkIM1N\yQhHxyLYNOfZd5_XkIM1N_ui_ux_002.spec.ts >> Color Contrast and Alignment Check >> yQhHxyLYNOfZd5_XkIM1N_ui_ux_002
- Location: generated-tests\run-yQhHxyLYNOfZd5_XkIM1N\yQhHxyLYNOfZd5_XkIM1N_ui_ux_002.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: getByRole('heading')
Expected pattern: /.*$/
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for getByRole('heading')

```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('Color Contrast and Alignment Check', () => {
  4  |   test('yQhHxyLYNOfZd5_XkIM1N_ui_ux_002', async ({ page }) => {
> 5  |     await expect(page.getByRole('heading')).toHaveText(/.*$/);
     |                                             ^ Error: expect(locator).toHaveText(expected) failed
  6  |     const headings = await page.locator('h1,h2,h3,h4,h5,h6');
  7  |     for (const heading of headings) {
  8  |         const { x, width } = await heading.boundingBox();
  9  |         expect(x).toBeGreaterThan(-5); // Ensure elements are visually aligned
  10 |     }
  11 |     
  12 |     await expect(page.getByRole('button')).toHaveText(/.*$/);
  13 |     const buttons = await page.locator('button, input[type="submit"], [role="button"]');
  14 |     for (const button of buttons) {
  15 |         const { x, width } = await button.boundingBox();
  16 |         expect(x).toBeGreaterThan(-5); // Ensure elements are visually aligned
  17 |     }
  18 |     
  19 |     await expect(page.getByRole('link')).toHaveText(/.*$/);
  20 |     const links = await page.locator('a');
  21 |     for (const link of links) {
  22 |         const { x, width } = await link.boundingBox();
  23 |         expect(x).toBeGreaterThan(-5); // Ensure elements are visually aligned
  24 |     }
  25 |     
  26 |     await expect(page.getByRole('region')).toHaveText(/.*$/);
  27 |     const regions = await page.locator('main, header, footer, section, nav');
  28 |     for (const region of regions) {
  29 |         const { x, width } = await region.boundingBox();
  30 |         expect(x).toBeGreaterThan(-5); // Ensure elements are visually aligned
  31 |     }
  32 |     
  33 |     await expect(page.getByRole('img')).toHaveAttribute('alt', /.*$/);
  34 |     const images = await page.locator('img');
  35 |     for (const image of images) {
  36 |         const { width, height } = await image.boundingBox();
  37 |         expect(width).toBeGreaterThan(0);
  38 |         expect(height).toBeGreaterThan(0); // Ensure image has dimensions
  39 |     }
  40 |     
  41 |     // Additional checks for color contrast can be added using a library like pa11y or similar to automate WCAG 2.1 AA standards check.
  42 |   });
  43 | });
  44 | 
```