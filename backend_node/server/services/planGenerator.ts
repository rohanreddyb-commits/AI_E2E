import { z } from 'zod';
import { generateCompletion } from '../utils/ai.js';

export async function generateTestPlan(
  applicationUrl: string, 
  discoveryModel: any, 
  parsedAnalysis: any, 
  userPrompt: string
): Promise<any> {
  const systemPrompt = `You are an expert QA Architect. 
Your job is to generate a comprehensive QA Test Plan (in strictly valid JSON) based on the application discovery and requirement analysis.

JSON Schema for your output:
{
  "suite_type": "string (e.g. Smoke, Regression, Core Features)",
  "test_cases": [
    {
      "title": "Short descriptive title of the test case",
      "description": "Detailed description of what the test case covers and expected outcomes",
      "priority": "high|medium|low"
    }
  ]
}

Only output valid JSON matching this schema, without markdown formatting.`;

  const discoverySummary = discoveryModel ? {
    url: discoveryModel.url,
    totalElements: discoveryModel.elements?.length || 0,
    interactiveElements: discoveryModel.interactiveElements
  } : null;

  const analysisSummary = parsedAnalysis ? {
    features: parsedAnalysis.features,
    business_rules: parsedAnalysis.business_rules,
    edge_cases: parsedAnalysis.edge_cases,
    error_scenarios: parsedAnalysis.error_scenarios
  } : null;

  const userMessage = `
Application URL: ${applicationUrl}

Discovery Summary:
${JSON.stringify(discoverySummary, null, 2)}

Requirement Analysis Summary:
${JSON.stringify(analysisSummary, null, 2)}

User Request:
"${userPrompt}"

Please output the QA Test Plan in JSON format.`;

  try {
    const content = await generateCompletion(systemPrompt, userMessage, true);
    return JSON.parse(content);
  } catch (error) {
    console.error('Failed to generate test plan:', error);
    throw new Error('Failed to generate test plan');
  }
}

// Schema validation
const StepSchema = z.object({
  block_type: z.enum(['navigate', 'click', 'type', 'verify', 'screenshot', 'wait', 'custom_ai']),
  description: z.string().min(1, 'Step description is required'),
  target_selector: z.string().nullable().optional(),
  value: z.string().nullable().optional(),
  assertion: z.string().nullable().optional(),
  fallback_selectors: z.array(z.string()).optional()
});

const FlowSchema = z.object({
  flowName: z.string().min(1, 'Flow name is required'),
  description: z.string().min(1, 'Flow description is required'),
  steps: z.array(StepSchema).min(1, 'At least one step is required')
});

export async function generateVisualFlow(
  testCase: any,
  url: string,
  discoveryModel: any
) {
  const maxRetries = 3;
  let lastError: Error | null = null;
  
  console.log(`[FlowGenerator] Generating flow for test case: ${testCase.title}`);
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`[FlowGenerator] Attempt ${attempt}/${maxRetries}`);
      
      const flow = await generateWithRetry(testCase, url, discoveryModel);
      
      // Validate with Zod
      const validated = FlowSchema.parse(flow);
      
      // Enhance with fallback selectors
      validated.steps = validated.steps.map((step: any) => ({
        ...step,
        fallback_selectors: step.fallback_selectors || 
          generateFallbackSelectors(step.target_selector)
      }));
      
      console.log(`[FlowGenerator] Successfully generated flow with ${validated.steps.length} steps`);
      return validated;
      
    } catch (error: any) {
      lastError = error as Error;
      console.warn(`[FlowGenerator] Attempt ${attempt} failed:`, error.message);
      
      // Wait before retry with exponential backoff
      if (attempt < maxRetries) {
        const delay = Math.pow(2, attempt) * 1000;
        await sleep(delay);
      }
    }
  }
  
  // All retries failed - use fallback
  console.warn('[FlowGenerator] All retries failed, using fallback flow');
  return generateFallbackFlow(testCase, url);
}

function generateFallbackSelectors(primarySelector?: string | null): string[] {
  if (!primarySelector) return [];
  
  const fallbacks: string[] = [];
  
  // Role-based to text-based
  if (primarySelector.startsWith('getByRole:')) {
    const match = primarySelector.match(/name="([^"]+)"/);
    if (match) {
      const text = match[1];
      fallbacks.push(`getByText:${text}`);
      fallbacks.push(`css:button:has-text("${text}")`);
      fallbacks.push(`css:a:has-text("${text}")`);
    }
  }
  
  // ID to attribute-based
  if (primarySelector.startsWith('css:#')) {
    const id = primarySelector.substring(5);
    fallbacks.push(`[id*="${id}"]`);
    fallbacks.push(`[data-testid*="${id}"]`);
  }
  
  // Test ID variations
  if (primarySelector.startsWith('getByTestId:')) {
    const testId = primarySelector.substring(12);
    fallbacks.push(`[data-testid="${testId}"]`);
    fallbacks.push(`[data-qa="${testId}"]`);
    fallbacks.push(`[data-cy="${testId}"]`);
  }
  
  return [...new Set(fallbacks)];
}

async function generateWithRetry(testCase: any, url: string, discoveryModel: any) {
  const interactiveSummary = discoveryModel ? 
    JSON.stringify(discoveryModel.interactiveElements || {}, null, 2) : 
    'No discovery data';
  
  const systemPrompt = `You are a visual test architect. Create test flows using universal selectors. Return strictly JSON.`;
  const userMessage = `URL: ${url}\nTest Case: ${JSON.stringify(testCase, null, 2)}\n\nDiscovered elements:\n${interactiveSummary}`;
  
  try {
    const content = await generateCompletion(systemPrompt, userMessage, true);
    return JSON.parse(content);
  } catch (error) {
    console.error('[FlowGenerator] Failed to generate flow:', error);
    throw error;
  }
}

function generateFallbackFlow(testCase: any, url: string) {
  const steps: any[] = [
    { block_type: 'navigate', description: 'Navigate to URL', target_selector: null, value: url },
    { block_type: 'screenshot', description: 'Take initial screenshot', target_selector: null, value: 'initial_state' }
  ];
  
  // Add up to 3 test steps as custom_ai
  if (testCase.steps && testCase.steps.length > 0) {
    const testSteps = testCase.steps.slice(0, 3).map((s: any, i: number) => ({
      block_type: 'custom_ai',
      description: s.description || `Step ${i + 1}`,
      target_selector: s.target || null,
      value: s.value || null,
      assertion: s.assertion || null
    }));
    steps.push(...testSteps);
  }
  
  return {
    flowName: `Fallback: ${testCase.title || 'Untitled Test'}`,
    description: `Fallback flow generated due to AI failure`,
    steps
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
