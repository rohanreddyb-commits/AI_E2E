import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { qwenGenerate } from '../llm/qwen.js';
import { TestScenario } from '../models/types.js';

// Ensure env variables are loaded
dotenv.config();

/**
 * Writes the generated code block into a complete, executable Playwright .spec.ts file.
 */
export function writeSpecFile(runId: string, scenario: TestScenario, generatedCode: string): string {
  const content = `import { test, expect } from '@playwright/test';
import { executeActionWithHealing } from '../../server/services/healing-engine/index.js';

test.describe('${scenario.name.replace(/'/g, "\\'")}', () => {
  test('${scenario.id}', async ({ page }) => {
    test.setTimeout(240000); // 240s (4 mins) timeout for self-healing tests
    const runId = '${runId}';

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
      ${generatedCode.split('\n').join('\n      ')}
    } catch (err) {
      console.error('failed step flow_${scenario.id}');
      throw err;
    }
  });
});
`;

  const testsDir = process.env.GENERATED_TESTS_DIR ?? './generated-tests';
  const runDir = path.resolve(testsDir, `run-${runId}`);

  if (!fs.existsSync(runDir)) {
    fs.mkdirSync(runDir, { recursive: true });
  }

  const filePath = path.join(runDir, `${scenario.id}.spec.ts`);
  fs.writeFileSync(filePath, content, 'utf8');
  return filePath;
}

function inferSemanticIntent(step: any): string {
  if (step.semanticIntent && typeof step.semanticIntent === 'string' && step.semanticIntent.trim()) {
    return step.semanticIntent.trim();
  }
  const text = `${step.description || ''} ${step.target || ''} ${step.value || ''}`.toLowerCase();
  if (text.includes('search')) return 'SEARCH_INPUT';
  if (text.includes('cart')) return 'CART_BUTTON';
  if (text.includes('login') || text.includes('sign in')) return 'LOGIN_BUTTON';
  if (text.includes('password')) return 'PASSWORD_INPUT';
  if (text.includes('email') || text.includes('username')) return 'USER_CREDENTIAL_INPUT';
  if (text.includes('checkout') || text.includes('buy')) return 'CHECKOUT_BUTTON';
  if (text.includes('review')) return 'REVIEW_BUTTON';
  if (text.includes('category') || text.includes('item') || text.includes('product')) return 'PRODUCT_ITEM_LINK';
  if (step.action === 'type') return 'SEARCH_OR_TEXT_INPUT';
  if (step.action === 'click') return 'INTERACTIVE_BUTTON';
  return 'INTERACTIVE_ELEMENT';
}

function compileScenarioToPlaywright(scenario: TestScenario): string {
  const codeLines: string[] = [];
  if (!scenario.steps || !Array.isArray(scenario.steps)) return '';
  
  for (let idx = 0; idx < scenario.steps.length; idx++) {
    const step = scenario.steps[idx];
    if (!step) continue;
    
    if (step.action === 'navigate') {
      const urlVal = step.value || step.target;
      codeLines.push(`await page.goto('${urlVal.replace(/'/g, "\\'")}');`);
      codeLines.push(`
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
      `);
    } else if (step.action === 'click') {
      let expectedOutcomeStr = 'undefined';
      for (let j = idx + 1; j < scenario.steps.length; j++) {
        const nextStep = scenario.steps[j];
        if (nextStep && nextStep.action === 'verify') {
          expectedOutcomeStr = `{ type: 'element_visible', value: '${nextStep.target.replace(/'/g, "\\'")}' }`;
          break;
        }
        if (nextStep && (nextStep.action === 'click' || nextStep.action === 'type' || nextStep.action === 'navigate' || nextStep.action === 'wait' || nextStep.action === 'screenshot' || nextStep.action === 'custom_ai')) {
          break;
        }
      }
      const semanticIntent = `'${inferSemanticIntent(step).replace(/'/g, "\\'")}'`;
      codeLines.push(`await executeActionWithHealing(page, { runId, testCaseId: '${scenario.id}', stepIndex: ${idx}, actionType: 'click', originalSelector: '${step.target.replace(/'/g, "\\'")}', value: '', stepDescription: '${(step.description || '').replace(/'/g, "\\'")}', semanticIntent: ${semanticIntent}, expectedOutcome: ${expectedOutcomeStr} });`);
    } else if (step.action === 'type') {
      let expectedOutcomeStr = 'undefined';
      for (let j = idx + 1; j < scenario.steps.length; j++) {
        const nextStep = scenario.steps[j];
        if (nextStep && nextStep.action === 'verify') {
          expectedOutcomeStr = `{ type: 'element_visible', value: '${nextStep.target.replace(/'/g, "\\'")}' }`;
          break;
        }
        if (nextStep && (nextStep.action === 'click' || nextStep.action === 'type' || nextStep.action === 'navigate' || nextStep.action === 'wait' || nextStep.action === 'screenshot' || nextStep.action === 'custom_ai')) {
          break;
        }
      }
      const semanticIntent = `'${inferSemanticIntent(step).replace(/'/g, "\\'")}'`;
      codeLines.push(`await executeActionWithHealing(page, { runId, testCaseId: '${scenario.id}', stepIndex: ${idx}, actionType: 'type', originalSelector: '${step.target.replace(/'/g, "\\'")}', value: '${(step.value || '').replace(/'/g, "\\'")}', stepDescription: '${(step.description || '').replace(/'/g, "\\'")}', semanticIntent: ${semanticIntent}, expectedOutcome: ${expectedOutcomeStr} });`);
    } else if (step.action === 'verify') {
      const semanticIntent = `'${inferSemanticIntent(step).replace(/'/g, "\\'")}'`;
      codeLines.push(`await executeActionWithHealing(page, { runId, testCaseId: '${scenario.id}', stepIndex: ${idx}, actionType: 'verify', originalSelector: '${step.target.replace(/'/g, "\\'")}', value: '${(step.assertion || 'visible').replace(/'/g, "\\'")}', stepDescription: '${(step.description || '').replace(/'/g, "\\'")}', semanticIntent: ${semanticIntent} });`);
    } else {
      codeLines.push(`// Custom action: ${step.action} on ${step.target}`);
    }
  }
  return codeLines.join('\n');
}

/**
 * Synthesizes Playwright test code statements programmatically based on the JSON scenario.
 */
export async function generateSpecCode(scenario: TestScenario): Promise<string> {
  return compileScenarioToPlaywright(scenario);
}


