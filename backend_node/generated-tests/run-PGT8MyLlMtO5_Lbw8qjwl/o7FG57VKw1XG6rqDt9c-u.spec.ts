import { test, expect } from '@playwright/test';
import { executeActionWithHealing } from '../../server/services/healing-engine/index.js';

test.describe('Verify Product Addition to Cart', () => {
  test('o7FG57VKw1XG6rqDt9c-u', async ({ page }) => {
    test.setTimeout(90000); // 90s timeout for self-healing tests
    const runId = 'PGT8MyLlMtO5_Lbw8qjwl';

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
            
      await executeActionWithHealing(page, { runId, testCaseId: 'o7FG57VKw1XG6rqDt9c-u', stepIndex: 1, actionType: 'click', originalSelector: '#nav-xshop > a.nav-a', value: '', stepDescription: 'Click on the \'Electronics\' menu', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'o7FG57VKw1XG6rqDt9c-u', stepIndex: 2, actionType: 'type', originalSelector: '#twotabsearchinput', value: 'Wireless Headphones', stepDescription: 'Type \'Wireless Headphones\' in the search bar', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'o7FG57VKw1XG6rqDt9c-u', stepIndex: 3, actionType: 'click', originalSelector: '.s-result-item .a-spacing-micro .a-size-base-plus a.a-link-normal', value: '', stepDescription: 'Click on the first wireless headphones result', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'o7FG57VKw1XG6rqDt9c-u', stepIndex: 4, actionType: 'click', originalSelector: '#add-to-cart-button', value: '', stepDescription: 'Add the selected product to cart', expectedOutcome: undefined });
      // Custom action: wait on 
      await executeActionWithHealing(page, { runId, testCaseId: 'o7FG57VKw1XG6rqDt9c-u', stepIndex: 6, actionType: 'click', originalSelector: '#nav-cart', value: '', stepDescription: 'Click on the \'Cart\' icon', expectedOutcome: { type: 'element_visible', value: '.a-row.a-spacing-mini .a-size-base-plus a.a-link-normal' } });
      await executeActionWithHealing(page, { runId, testCaseId: 'o7FG57VKw1XG6rqDt9c-u', stepIndex: 7, actionType: 'verify', originalSelector: '.a-row.a-spacing-mini .a-size-base-plus a.a-link-normal', value: 'visible', stepDescription: 'Verify the first product is in the cart' });
      await executeActionWithHealing(page, { runId, testCaseId: 'o7FG57VKw1XG6rqDt9c-u', stepIndex: 8, actionType: 'click', originalSelector: '#nav-xshop > a.nav-a', value: '', stepDescription: 'Click on the \'Electronics\' menu again to repeat search', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'o7FG57VKw1XG6rqDt9c-u', stepIndex: 9, actionType: 'type', originalSelector: '#twotabsearchinput', value: 'Smartwatches', stepDescription: 'Type \'Smartwatches\' in the search bar', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'o7FG57VKw1XG6rqDt9c-u', stepIndex: 10, actionType: 'click', originalSelector: '.s-result-item .a-spacing-micro .a-size-base-plus a.a-link-normal', value: '', stepDescription: 'Click on the first smartwatch result', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'o7FG57VKw1XG6rqDt9c-u', stepIndex: 11, actionType: 'click', originalSelector: '#add-to-cart-button', value: '', stepDescription: 'Add the selected product to cart', expectedOutcome: undefined });
      // Custom action: wait on 
      await executeActionWithHealing(page, { runId, testCaseId: 'o7FG57VKw1XG6rqDt9c-u', stepIndex: 13, actionType: 'click', originalSelector: '#nav-cart', value: '', stepDescription: 'Click on the \'Cart\' icon again to verify both products', expectedOutcome: { type: 'element_visible', value: '.a-row.a-spacing-mini .a-size-base-plus a.a-link-normal' } });
      await executeActionWithHealing(page, { runId, testCaseId: 'o7FG57VKw1XG6rqDt9c-u', stepIndex: 14, actionType: 'verify', originalSelector: '.a-row.a-spacing-mini .a-size-base-plus a.a-link-normal', value: 'visible', stepDescription: 'Verify both products are in the cart' });
    } catch (err) {
      console.error('failed step flow_o7FG57VKw1XG6rqDt9c-u');
      throw err;
    }
  });
});
