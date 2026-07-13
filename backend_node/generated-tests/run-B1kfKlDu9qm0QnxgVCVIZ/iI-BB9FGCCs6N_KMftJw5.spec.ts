import { test, expect } from '@playwright/test';
import { executeActionWithHealing } from '../../server/services/healing-engine/index.js';

test.describe('Verify Add to Cart Functionality', () => {
  test('iI-BB9FGCCs6N_KMftJw5', async ({ page }) => {
    test.setTimeout(90000); // 90s timeout for self-healing tests
    const runId = 'B1kfKlDu9qm0QnxgVCVIZ';

    // Attach Console log listener
    page.on('console', msg => {
      const text = msg.text().trim();
      if (text) {
        console.log('CONSOLE_LOG: [' + msg.type() + '] ' + text);
      }
    });

    // Attach Network request listener
    page.on('request', req => {
      console.log('NETWORK_LOG: request ' + req.method() + ' ' + req.url());
    });

    // Attach Network response listener
    page.on('response', res => {
      console.log('NETWORK_LOG: response ' + res.status() + ' ' + res.url());
    });

    // Attach CDP screencast stream
    try {
      const client = await page.context().newCDPSession(page);
      await client.send('Page.startScreencast', { format: 'jpeg', quality: 40 });
      client.on('Page.screencastFrame', ({ data, sessionId }) => {
        console.log('SCREENCAST_FRAME:' + data);
        client.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
      });
    } catch (cdpErr) {
      console.error('Failed to start CDP screencast:', cdpErr);
    }

    try {
      await page.goto('https://amazon.in');
      
            // Dismiss cookie/consent dialogs automatically
            try {
              await page.waitForTimeout(2000);
              const consentSelectors = [
                'button:has-text("Accept")',
                'button:has-text("Agree")',
                'button:has-text("Accept all")',
                'button:has-text("I agree")',
                'button:has-text("Allow all")',
                'button:has-text("Reject all")',
                '[aria-label*="Accept"]',
                '[aria-label*="Agree"]',
                '#agree-button',
                'button.yt-spec-button-shape-next--filled'
              ];
              for (const sel of consentSelectors) {
                const btn = page.locator(sel);
                if (await btn.count() > 0 && await btn.first().isVisible()) {
                  console.log('Dismissing consent screen using: ' + sel);
                  await btn.first().click();
                  await page.waitForTimeout(1000);
                  break;
                }
              }
            } catch (_) {}
            
      await executeActionWithHealing(page, { runId, testCaseId: 'iI-BB9FGCCs6N_KMftJw5', stepIndex: 1, actionType: 'click', originalSelector: '#nav-xshop > li:nth-child(2)', value: '', stepDescription: 'Click on the \'Electronics\' menu', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'iI-BB9FGCCs6N_KMftJw5', stepIndex: 2, actionType: 'click', originalSelector: '.nav-flyout-compact-desktop .nav-a', value: '', stepDescription: 'Click on a specific electronics product (e.g., Laptops & Accessories)', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'iI-BB9FGCCs6N_KMftJw5', stepIndex: 3, actionType: 'type', originalSelector: '#twotabsearchinput', value: 'Apple MacBook Pro', stepDescription: 'Type \'Apple MacBook Pro\' in the search bar', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'iI-BB9FGCCs6N_KMftJw5', stepIndex: 4, actionType: 'click', originalSelector: '#nav-search-submit-button', value: '', stepDescription: 'Click on the search button to submit the query', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'iI-BB9FGCCs6N_KMftJw5', stepIndex: 5, actionType: 'click', originalSelector: '.s-result-item:nth-child(1) .a-link-normal', value: '', stepDescription: 'Select a MacBook Pro from the search results', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'iI-BB9FGCCs6N_KMftJw5', stepIndex: 6, actionType: 'click', originalSelector: '#add-to-cart-button', value: '', stepDescription: 'Click on \'Add to Cart\'', expectedOutcome: undefined });
      // Custom action: wait on 
      await executeActionWithHealing(page, { runId, testCaseId: 'iI-BB9FGCCs6N_KMftJw5', stepIndex: 8, actionType: 'click', originalSelector: '#nav-cart', value: '', stepDescription: 'Click on \'Cart\'', expectedOutcome: { type: 'element_visible', value: '.a-row.a-spacing-mini .a-size-base-plus' } });
      await executeActionWithHealing(page, { runId, testCaseId: 'iI-BB9FGCCs6N_KMftJw5', stepIndex: 9, actionType: 'verify', originalSelector: '.a-row.a-spacing-mini .a-size-base-plus', value: 'visible', stepDescription: 'Verify the cart contains the MacBook Pro' });
      await executeActionWithHealing(page, { runId, testCaseId: 'iI-BB9FGCCs6N_KMftJw5', stepIndex: 10, actionType: 'click', originalSelector: '#nav-xshop > li:nth-child(2)', value: '', stepDescription: 'Click on \'Electronics\' menu again to repeat the process', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'iI-BB9FGCCs6N_KMftJw5', stepIndex: 11, actionType: 'click', originalSelector: '.nav-flyout-compact-desktop .nav-a', value: '', stepDescription: 'Select a different product (e.g., Smartphones & Accessories)', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'iI-BB9FGCCs6N_KMftJw5', stepIndex: 12, actionType: 'type', originalSelector: '#twotabsearchinput', value: 'Samsung Galaxy S21', stepDescription: 'Type \'Samsung Galaxy S21\' in the search bar', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'iI-BB9FGCCs6N_KMftJw5', stepIndex: 13, actionType: 'click', originalSelector: '#nav-search-submit-button', value: '', stepDescription: 'Click on the search button to submit the query', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'iI-BB9FGCCs6N_KMftJw5', stepIndex: 14, actionType: 'click', originalSelector: '.s-result-item:nth-child(1) .a-link-normal', value: '', stepDescription: 'Select a Samsung Galaxy S21 from the search results', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'iI-BB9FGCCs6N_KMftJw5', stepIndex: 15, actionType: 'click', originalSelector: '#add-to-cart-button', value: '', stepDescription: 'Click on \'Add to Cart\'', expectedOutcome: undefined });
      // Custom action: wait on 
      await executeActionWithHealing(page, { runId, testCaseId: 'iI-BB9FGCCs6N_KMftJw5', stepIndex: 17, actionType: 'click', originalSelector: '#nav-cart', value: '', stepDescription: 'Click on \'Cart\'', expectedOutcome: { type: 'element_visible', value: '.a-row.a-spacing-mini .a-size-base-plus' } });
      await executeActionWithHealing(page, { runId, testCaseId: 'iI-BB9FGCCs6N_KMftJw5', stepIndex: 18, actionType: 'verify', originalSelector: '.a-row.a-spacing-mini .a-size-base-plus', value: 'visible', stepDescription: 'Verify the cart contains both MacBook Pro and Samsung Galaxy S21' });
      // Custom action: screenshot on 
    } catch (err) {
      console.error('failed step flow_iI-BB9FGCCs6N_KMftJw5');
      throw err;
    }
  });
});
