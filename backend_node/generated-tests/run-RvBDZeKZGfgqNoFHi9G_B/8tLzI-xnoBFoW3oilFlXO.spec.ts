import { test, expect } from '@playwright/test';
import { executeActionWithHealing } from '../../server/services/healing-engine/index.js';

test.describe('Add Single Product to Cart from Search Results', () => {
  test('8tLzI-xnoBFoW3oilFlXO', async ({ page }) => {
    test.setTimeout(240000); // 240s (4 mins) timeout for self-healing tests
    const runId = 'RvBDZeKZGfgqNoFHi9G_B';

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
            
      await executeActionWithHealing(page, { runId, testCaseId: '8tLzI-xnoBFoW3oilFlXO', stepIndex: 1, actionType: 'type', originalSelector: 'input#twotabsearchtextbox', value: 'laptop', stepDescription: 'Type \'laptop\' into the search bar.', semanticIntent: 'SEARCH_INPUT', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: '8tLzI-xnoBFoW3oilFlXO', stepIndex: 2, actionType: 'click', originalSelector: 'input#nav-search-submit-button', value: '', stepDescription: 'Click the search button to submit the query.', semanticIntent: 'SEARCH_INPUT', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: '8tLzI-xnoBFoW3oilFlXO', stepIndex: 3, actionType: 'click', originalSelector: 'div[data-component-type=\'s-search-result\'] h2 a', value: '', stepDescription: 'Click on the first product link in the search results.', semanticIntent: 'SEARCH_INPUT', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: '8tLzI-xnoBFoW3oilFlXO', stepIndex: 4, actionType: 'click', originalSelector: 'input#add-to-cart-button', value: '', stepDescription: 'Click the \'Add to Cart\' button on the product page.', semanticIntent: 'CART_BUTTON', expectedOutcome: { type: 'element_visible', value: 'span#nav-cart-count' } });
      await executeActionWithHealing(page, { runId, testCaseId: '8tLzI-xnoBFoW3oilFlXO', stepIndex: 5, actionType: 'verify', originalSelector: 'span#nav-cart-count', value: 'text_content_matches_regex: [1-9][0-9]*', stepDescription: 'Verify that the cart count shows at least one item.', semanticIntent: 'CART_BUTTON' });
      // Custom action: screenshot on div#nav-cart-count-container
    } catch (err) {
      console.error('failed step flow_8tLzI-xnoBFoW3oilFlXO');
      throw err;
    }
  });
});
