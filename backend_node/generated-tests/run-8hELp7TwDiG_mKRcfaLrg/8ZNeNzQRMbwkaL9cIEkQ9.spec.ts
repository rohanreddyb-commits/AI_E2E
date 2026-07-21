import { test, expect } from '@playwright/test';
import { executeActionWithHealing } from '../../server/services/healing-engine/index.js';

test.describe('Validate searching for multiple products and adding them to the cart in a single session', () => {
  test('8ZNeNzQRMbwkaL9cIEkQ9', async ({ page }) => {
    test.setTimeout(90000); // 90s timeout for self-healing tests
    const runId = '8hELp7TwDiG_mKRcfaLrg';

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
            
      await executeActionWithHealing(page, { runId, testCaseId: '8ZNeNzQRMbwkaL9cIEkQ9', stepIndex: 1, actionType: 'type', originalSelector: '#twotabsearchtextbox', value: 'smartphone', stepDescription: 'Type \'smartphone\' into the search bar', semanticIntent: '', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: '8ZNeNzQRMbwkaL9cIEkQ9', stepIndex: 2, actionType: 'click', originalSelector: '#nav-search-submit-button', value: '', stepDescription: 'Click the search button to submit \'smartphone\' query', semanticIntent: '', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: '8ZNeNzQRMbwkaL9cIEkQ9', stepIndex: 3, actionType: 'click', originalSelector: 'div[data-component-type=\'s-search-result\'] h2 a.a-link-normal', value: '', stepDescription: 'Click on the first smartphone product in the search results', semanticIntent: '', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: '8ZNeNzQRMbwkaL9cIEkQ9', stepIndex: 4, actionType: 'click', originalSelector: '#add-to-cart-button', value: '', stepDescription: 'Click \'Add to Cart\' button for the smartphone', semanticIntent: '', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: '8ZNeNzQRMbwkaL9cIEkQ9', stepIndex: 5, actionType: 'type', originalSelector: '#twotabsearchtextbox', value: 'men\'s shirt', stepDescription: 'Type \'men\'s shirt\' into the search bar', semanticIntent: '', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: '8ZNeNzQRMbwkaL9cIEkQ9', stepIndex: 6, actionType: 'click', originalSelector: '#nav-search-submit-button', value: '', stepDescription: 'Click the search button to submit \'men\'s shirt\' query', semanticIntent: '', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: '8ZNeNzQRMbwkaL9cIEkQ9', stepIndex: 7, actionType: 'click', originalSelector: 'div[data-component-type=\'s-search-result\'] h2 a.a-link-normal', value: '', stepDescription: 'Click on the first men\'s shirt product in the search results', semanticIntent: '', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: '8ZNeNzQRMbwkaL9cIEkQ9', stepIndex: 8, actionType: 'click', originalSelector: '#add-to-cart-button', value: '', stepDescription: 'Click \'Add to Cart\' button for the men\'s shirt', semanticIntent: '', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: '8ZNeNzQRMbwkaL9cIEkQ9', stepIndex: 9, actionType: 'click', originalSelector: '#nav-cart', value: '', stepDescription: 'Navigate to the shopping cart', semanticIntent: '', expectedOutcome: { type: 'element_visible', value: 'div.sc-list-item-content span.a-truncate-content' } });
      await executeActionWithHealing(page, { runId, testCaseId: '8ZNeNzQRMbwkaL9cIEkQ9', stepIndex: 10, actionType: 'verify', originalSelector: 'div.sc-list-item-content span.a-truncate-content', value: 'text_content', stepDescription: 'Verify that \'smartphone\' is present in the cart', semanticIntent: '' });
      await executeActionWithHealing(page, { runId, testCaseId: '8ZNeNzQRMbwkaL9cIEkQ9', stepIndex: 11, actionType: 'verify', originalSelector: 'div.sc-list-item-content span.a-truncate-content', value: 'text_content', stepDescription: 'Verify that \'men\'s shirt\' is present in the cart', semanticIntent: '' });
    } catch (err) {
      console.error('failed step flow_8ZNeNzQRMbwkaL9cIEkQ9');
      throw err;
    }
  });
});
