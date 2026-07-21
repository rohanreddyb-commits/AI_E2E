import { test, expect } from '@playwright/test';
import { executeActionWithHealing } from '../../server/services/healing-engine/index.js';

test.describe('Search for multiple products during one session and add to cart', () => {
  test('yXrQyUo0_j1KZjPR386Dc', async ({ page }) => {
    test.setTimeout(90000); // 90s timeout for self-healing tests
    const runId = 'zzMF-unW-XipQe7u3zPE0';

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
            
      await executeActionWithHealing(page, { runId, testCaseId: 'yXrQyUo0_j1KZjPR386Dc', stepIndex: 1, actionType: 'click', originalSelector: '#nav-search-submit-button', value: '', stepDescription: 'Click on the search icon', semanticIntent: '', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'yXrQyUo0_j1KZjPR386Dc', stepIndex: 2, actionType: 'type', originalSelector: '#twotabsearchinput', value: 'Laptop', stepDescription: 'Type \'Laptop\' in the search bar and submit the query', semanticIntent: '', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'yXrQyUo0_j1KZjPR386Dc', stepIndex: 3, actionType: 'click', originalSelector: '.s-result-item .a-spacing-micro .a-size-base-plus:nth-child(1)', value: '', stepDescription: 'Click on a laptop result to view its details', semanticIntent: '', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'yXrQyUo0_j1KZjPR386Dc', stepIndex: 4, actionType: 'click', originalSelector: '#add-to-cart-button', value: '', stepDescription: 'Add the selected laptop to cart', semanticIntent: '', expectedOutcome: undefined });
      // Custom action: wait on 
      await executeActionWithHealing(page, { runId, testCaseId: 'yXrQyUo0_j1KZjPR386Dc', stepIndex: 6, actionType: 'click', originalSelector: '#nav-cart', value: '', stepDescription: 'Click on the cart icon to view the cart contents', semanticIntent: '', expectedOutcome: { type: 'element_visible', value: '.a-row.a-spacing-mini .a-size-base-plus:nth-child(1)' } });
      await executeActionWithHealing(page, { runId, testCaseId: 'yXrQyUo0_j1KZjPR386Dc', stepIndex: 7, actionType: 'verify', originalSelector: '.a-row.a-spacing-mini .a-size-base-plus:nth-child(1)', value: 'contains text \'Laptop\'', stepDescription: 'Verify that the laptop is added to the cart', semanticIntent: '' });
      await executeActionWithHealing(page, { runId, testCaseId: 'yXrQyUo0_j1KZjPR386Dc', stepIndex: 8, actionType: 'click', originalSelector: '#nav-xshop > li:nth-child(2) > a', value: '', stepDescription: 'Click on a different product category, e.g., \'Mobiles\'', semanticIntent: '', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'yXrQyUo0_j1KZjPR386Dc', stepIndex: 9, actionType: 'type', originalSelector: '#twotabsearchinput', value: 'Smartphone', stepDescription: 'Type \'Smartphone\' in the search bar and submit the query', semanticIntent: '', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'yXrQyUo0_j1KZjPR386Dc', stepIndex: 10, actionType: 'click', originalSelector: '.s-result-item .a-spacing-micro .a-size-base-plus:nth-child(1)', value: '', stepDescription: 'Click on a smartphone result to view its details', semanticIntent: '', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'yXrQyUo0_j1KZjPR386Dc', stepIndex: 11, actionType: 'click', originalSelector: '#add-to-cart-button', value: '', stepDescription: 'Add the selected smartphone to cart', semanticIntent: '', expectedOutcome: undefined });
      // Custom action: wait on 
      await executeActionWithHealing(page, { runId, testCaseId: 'yXrQyUo0_j1KZjPR386Dc', stepIndex: 13, actionType: 'click', originalSelector: '#nav-cart', value: '', stepDescription: 'Click on the cart icon to view the updated cart contents', semanticIntent: '', expectedOutcome: { type: 'element_visible', value: '.a-row.a-spacing-mini .a-size-base-plus:nth-child(1)' } });
      await executeActionWithHealing(page, { runId, testCaseId: 'yXrQyUo0_j1KZjPR386Dc', stepIndex: 14, actionType: 'verify', originalSelector: '.a-row.a-spacing-mini .a-size-base-plus:nth-child(1)', value: 'contains text \'Laptop\' and contains text \'Smartphone\'', stepDescription: 'Verify that both laptop and smartphone are added to the cart', semanticIntent: '' });
    } catch (err) {
      console.error('failed step flow_yXrQyUo0_j1KZjPR386Dc');
      throw err;
    }
  });
});
