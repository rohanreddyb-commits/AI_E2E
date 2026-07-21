import { test, expect } from '@playwright/test';
import { executeActionWithHealing } from '../../server/services/healing-engine/index.js';

test.describe('Search for multiple products during one session', () => {
  test('LUnqSB_lW8UCNjS663-_H', async ({ page }) => {
    test.setTimeout(90000); // 90s timeout for self-healing tests
    const runId = '500o1hie4xY5NmGNfTKPX';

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
            
      // Custom action: wait on 
      await executeActionWithHealing(page, { runId, testCaseId: 'LUnqSB_lW8UCNjS663-_H', stepIndex: 2, actionType: 'click', originalSelector: '.search-icon-button', value: '', stepDescription: 'Click on search icon', semanticIntent: '', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'LUnqSB_lW8UCNjS663-_H', stepIndex: 3, actionType: 'type', originalSelector: '#ac_search_input', value: 'Electronics', stepDescription: 'Type \'Electronics\' in search bar', semanticIntent: '', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'LUnqSB_lW8UCNjS663-_H', stepIndex: 4, actionType: 'click', originalSelector: '.s-result-item-link', value: '', stepDescription: 'Click on Electronics category', semanticIntent: '', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'LUnqSB_lW8UCNjS663-_H', stepIndex: 5, actionType: 'type', originalSelector: '#ac_search_input', value: 'Smartphones', stepDescription: 'Type \'Smartphones\' in search bar', semanticIntent: '', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'LUnqSB_lW8UCNjS663-_H', stepIndex: 6, actionType: 'click', originalSelector: '.s-result-item-link', value: '', stepDescription: 'Click on Smartphones category', semanticIntent: '', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'LUnqSB_lW8UCNjS663-_H', stepIndex: 7, actionType: 'type', originalSelector: '#ac_search_input', value: 'Headphones', stepDescription: 'Type \'Headphones\' in search bar', semanticIntent: '', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'LUnqSB_lW8UCNjS663-_H', stepIndex: 8, actionType: 'click', originalSelector: '.s-result-item-link', value: '', stepDescription: 'Click on Headphones category', semanticIntent: '', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'LUnqSB_lW8UCNjS663-_H', stepIndex: 9, actionType: 'click', originalSelector: '.add-to-cart-button', value: '', stepDescription: 'Click on Add to Cart button', semanticIntent: '', expectedOutcome: undefined });
      // Custom action: wait on 
      await executeActionWithHealing(page, { runId, testCaseId: 'LUnqSB_lW8UCNjS663-_H', stepIndex: 11, actionType: 'click', originalSelector: '.cart-icon', value: '', stepDescription: 'Click on Cart button', semanticIntent: '', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'LUnqSB_lW8UCNjS663-_H', stepIndex: 12, actionType: 'type', originalSelector: '#cart-search-input', value: 'Headphones', stepDescription: 'Type \'Headphones\' in cart search bar', semanticIntent: '', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'LUnqSB_lW8UCNjS663-_H', stepIndex: 13, actionType: 'click', originalSelector: '.s-result-item-link', value: '', stepDescription: 'Click on Headphones item in cart', semanticIntent: '', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'LUnqSB_lW8UCNjS663-_H', stepIndex: 14, actionType: 'type', originalSelector: '#cart-search-input', value: 'Review', stepDescription: 'Type \'Review\' in cart search bar', semanticIntent: '', expectedOutcome: undefined });
      await executeActionWithHealing(page, { runId, testCaseId: 'LUnqSB_lW8UCNjS663-_H', stepIndex: 15, actionType: 'click', originalSelector: '.review-button', value: '', stepDescription: 'Click on Review button', semanticIntent: '', expectedOutcome: undefined });
      // Custom action: screenshot on 
    } catch (err) {
      console.error('failed step flow_LUnqSB_lW8UCNjS663-_H');
      throw err;
    }
  });
});
