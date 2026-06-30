import { test, expect } from '@playwright/test';

test.describe('Verify color contrast and alignment of all elements', () => {
  test('1PX-aQo-FyeCVA_qL4f8F_scenario_002', async ({ page }) => {
    const page = await browser.newPage();
    
    await page.goto('http://yourwebsite.com');
    
    // Verify color contrast of all text elements
    const rootSelector = ':root';
    const root = await page.locator(rootSelector);
    const box = await root.boundingBox();
    expect(box).not.toBeNull();
    
    await page.evaluate((rootSelector) => {
      const elements = document.querySelectorAll(':is(:root, *:not(style), style)');
      elements.forEach((element) => {
        if (element.tagName.toLowerCase() === 'style' || element.style.color === '') return;
        const contrastRatio = calculateContrastRatio(element.style.color, getBackgroundColor(rootSelector));
        expect(contrastRatio).toBeGreaterThanOrEqual(4.5);
      });
    }, rootSelector);
    
    // Verify alignment of elements
    const pageContainer = await page.locator('.page-container');
    await expect(pageContainer).toHaveCount(1);
    const box = await pageContainer.boundingBox();
    expect(box).not.toBeNull();
    
    await page.evaluate((container) => {
      const elements = container.querySelectorAll('*[style*="position: absolute"]')
      elements.forEach(element => {
        const rect = element.getBoundingClientRect();
        expect(rect.top).toBeGreaterThanOrEqual(0);
        expect(rect.left).toBeGreaterThanOrEqual(0);
      });
    }, pageContainer);
    
    await page.close();
  });
});
