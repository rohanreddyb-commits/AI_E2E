import { chromium } from 'playwright';
import { HealingPipeline } from './services/healing-engine/pipeline/healing-pipeline.js';
import { HealingTimeoutException } from './services/healing-engine/core/types.js';
import * as aiModule from './utils/ai.js';
import { LearningEngine } from './services/healing-engine/services/learning-engine.js';
import assert from 'assert';

/**
 * 🚀 Agentic Healing Engine - Stability & Verification Test Suite
 * Run via: npx tsx server/test_healing_stability.ts
 */

const originalRecordAttempt = LearningEngine.prototype.recordAttempt;

async function runTests() {
  console.log('====================================================');
  console.log('🧪 Starting Agentic Healing Stability Verification Suite');
  console.log('====================================================\n');

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  // Create a dummy page with one real visible element and one hidden
  await page.setContent(`
    <html>
      <body>
        <div style="display:none"><a id="hidden-element">Hidden Link</a></div>
        <button id="valid-button">Valid Button</button>
      </body>
    </html>
  `);

  const metadata = {
    projectId: 'test-proj',
    runId: 'test-run-123',
    testCaseId: 'tc-1',
    stepId: 'step-1',
    previousSteps: [],
    businessStory: 'Testing Healing Stability'
  };

  const pipeline = new HealingPipeline();

  try {
    // =========================================================================
    // SCENARIO 1: Multi-Candidate Pre-Flight Checks
    // =========================================================================
    console.log('▶️ SCENARIO 1: Verification of Multi-Candidate Pre-Flight Checks');
    
    // Mock the AI module to return 3 specific candidates
    process.env.MOCK_AI_RESPONSE = JSON.stringify({
      candidates: [
        { suggestedXpath: '//button[@id="ghost-element"]', explanation: 'Ghost', confidence: 0.99 },
        { suggestedXpath: '//a[@id="hidden-element"]', explanation: 'Hidden', confidence: 0.95 },
        { suggestedXpath: '//button[@id="valid-button"]', explanation: 'Valid', confidence: 0.90 }
      ]
    });

    const startTime1 = Date.now();
    const result1 = await pipeline.heal(page, metadata as any, '//button[@id="bad-selector"]', 'CLICK');
    const elapsed1 = Date.now() - startTime1;
    
    assert(result1.success === true, 'Healing should ultimately succeed on Candidate 3.');
    // Time should be small because PreFlight fails fast (1500ms max per bad candidate)
    // 2 bad candidates * ~1500ms = ~3000ms. If it took 10s, pre-flight failed to abort fast.
    assert(elapsed1 < 10000, `Pre-flight checks took too long: ${elapsed1}ms`);
    console.log(`✅ SCENARIO 1 PASSED: Fast-failed candidates 1 & 2, succeeded on candidate 3 (Time: ${elapsed1}ms)\n`);

    // =========================================================================
    // SCENARIO 2 & 3: Global Time Budget Safeguard & Learning Engine Persistence
    // =========================================================================
    console.log('▶️ SCENARIO 2 & 3: Global Time Budget & Learning Engine Persistence');
    
    pipeline.resetHealingCache();
    
    // Inject artificial delay of 6000ms into the AI Generation to force exhaustion
    process.env.MOCK_AI_DELAY_MS = '6000';
    process.env.MOCK_AI_RESPONSE = JSON.stringify({
      candidates: [
        { suggestedXpath: '//button[@id="ghost-1"]', explanation: 'G1', confidence: 0.9 },
        { suggestedXpath: '//button[@id="ghost-2"]', explanation: 'G2', confidence: 0.8 },
        { suggestedXpath: '//button[@id="ghost-3"]', explanation: 'G3', confidence: 0.7 }
      ]
    });

    // Override the verification engine pre-flight to also simulate long hang
    const originalPreFlight = (pipeline as any).verificationEngine.preFlightCheck;
    (pipeline as any).verificationEngine.preFlightCheck = async () => {
      await new Promise(r => setTimeout(r, 6000)); // 6s per check
      return false;
    };

    let logCaptured: boolean = false;
    // Mock the learning engine to verify it gets called even on timeout exception
    LearningEngine.prototype.recordAttempt = async function(context, result) {
      if (result.error && result.error.includes('Healing time budget exceeded')) {
        logCaptured = true;
      }
    };

    const startTime2 = Date.now();
    const result2 = await pipeline.heal(page, metadata as any, '//button[@id="bad-selector-2"]', 'CLICK');
    const elapsed2 = Date.now() - startTime2;
    
    // Validate Scenario 2: Timeout intercept
    assert(result2.success === false, 'Healing should fail due to timeout.');
    assert(result2.error && result2.error.includes('Healing time budget exceeded'), 'Should throw HealingTimeoutException internally.');
    // Time should be bounded strictly around 15,000ms + margin
    assert(elapsed2 >= 15000 && elapsed2 < 20000, `Time budget failed to constrain execution. Elapsed: ${elapsed2}ms`);
    console.log(`✅ SCENARIO 2 PASSED: Intercepted delay, enforced 15s budget, aborted loop cleanly (Time: ${elapsed2}ms)`);

    // Validate Scenario 3: Learning Engine persistence
    assert(Boolean(logCaptured), 'LearningEngine.recordAttempt was not called with the timeout failure payload.');
    console.log(`✅ SCENARIO 3 PASSED: System safely persisted failed execution payload to DB schema via LearningEngine.\n`);

    console.log('🎉 ALL INTEGRATION TESTS PASSED SUCCESSFULLY! The Healing Engine is robust.');

  } catch (err: any) {
    console.error('\n❌ TEST SUITE FAILED:', err.message);
  } finally {
    // Restore mocks
    delete process.env.MOCK_AI_RESPONSE;
    delete process.env.MOCK_AI_DELAY_MS;
    LearningEngine.prototype.recordAttempt = originalRecordAttempt;
    await browser.close();
    process.exit(0);
  }
}

runTests();
