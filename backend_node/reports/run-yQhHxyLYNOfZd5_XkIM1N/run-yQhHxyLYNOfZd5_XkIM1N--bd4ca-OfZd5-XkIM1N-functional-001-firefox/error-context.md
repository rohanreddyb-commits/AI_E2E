# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: run-yQhHxyLYNOfZd5_XkIM1N\yQhHxyLYNOfZd5_XkIM1N_functional_001.spec.ts >> Form Validation and Error Handling >> yQhHxyLYNOfZd5_XkIM1N_functional_001
- Location: generated-tests\run-yQhHxyLYNOfZd5_XkIM1N\yQhHxyLYNOfZd5_XkIM1N_functional_001.spec.ts:4:7

# Error details

```
TypeError: page.navigate is not a function
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('Form Validation and Error Handling', () => {
  4  |   test('yQhHxyLYNOfZd5_XkIM1N_functional_001', async ({ page }) => {
> 5  |     await page.navigate('#contact-form');
     |                ^ TypeError: page.navigate is not a function
  6  |     const submitButton = page.getByRole('button', { name: 'Submit' });
  7  |     await expect(submitButton).toBeEnabled();
  8  |     await submitButton.click();
  9  |     const errorMessages = page.locator('.error-message');
  10 |     await expect(errorMessages).toHaveCount(1);
  11 |     await expect(errorMessages.first()).toHaveText('Please fill out this field.');
  12 |   });
  13 | });
  14 | 
```