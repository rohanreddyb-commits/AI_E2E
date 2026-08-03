import { z } from 'zod';
import { generateCompletion } from '../utils/ai.js';

export async function generateTestPlan(
  applicationUrl: string,
  discoveryModel: any,
  parsedAnalysis: any,
  userPrompt: string,
  requirementKeys?: string[]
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
      "priority": "high|medium|low",
      "covered_requirement_keys": ["REQ-0001", "REQ-0007"]
    }
  ]
}

"covered_requirement_keys" MUST only use req_key values from the "Requirement Keys" list provided below — never invent new ones.
If a test case does not map to any listed requirement key, return an empty array for it.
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

Requirement Keys (choose from these only for covered_requirement_keys):
${JSON.stringify(requirementKeys || [], null, 2)}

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
  fallback_selectors: z.array(z.string()).optional(),
  // NEW: semanticIntent field
  semanticIntent: z.string().optional()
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
      
      // NEW: Add semantic intent to each step
      validated.steps = addSemanticIntentToSteps(validated.steps, discoveryModel);
      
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
  const fallbackFlow = generateFallbackFlow(testCase, url);
  // Add semantic intent to fallback flow steps
  fallbackFlow.steps = addSemanticIntentToSteps(fallbackFlow.steps, discoveryModel);
  return fallbackFlow;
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

/**
 * Adds semanticIntent to each step based on step details and discovery model.
 * @param steps Array of step objects
 * @param discoveryModel The discovery model containing element information
 * @returns Steps with semanticIntent added
 */
function addSemanticIntentToSteps(steps: any[], discoveryModel: any): any[] {
  // If no discovery model, we cannot generate meaningful semantic intent
  if (!discoveryModel || !discoveryModel.elements) {
    return steps.map(step => ({
      ...step,
      semanticIntent: step.semanticIntent || `${step.block_type} action` // fallback
    }));
  }

  // Create a map of elements by selector for quick lookup
  const elementMap = new Map<string, any>();
  discoveryModel.elements.forEach((el: any) => {
    // Store by multiple selector types for lookup
    if (el.id) {
      elementMap.set(`#${el.id}`, el);
    }
    if (el.testId) {
      elementMap.set(`[data-testid="${el.testId}"]`, el);
      elementMap.set(`[data-test="${el.testId}"]`, el);
    }
    // We could add more selectors, but for simplicity, we'll use the ones above
  });

  return steps.map(step => {
    // If semanticIntent already exists (e.g., from LLM), keep it
    if (step.semanticIntent) {
      return step;
    }

    // Only add semanticIntent to actionable steps
    if (!['click', 'type', 'verify'].includes(step.block_type)) {
      return {
        ...step,
        semanticIntent: `${step.block_type} action` // generic fallback
      };
    }

    // Try to find the element in the discovery model
    const targetSelector = step.target_selector;
    let element: any = null;
    if (targetSelector) {
      // Try exact match first
      element = elementMap.get(targetSelector);
      
      // If not found, try to find by partial match (simplified)
      if (!element) {
        for (const [selector, el] of elementMap.entries()) {
          if (targetSelector.includes(selector) || selector.includes(targetSelector)) {
            element = el;
            break;
          }
        }
      }
    }

    let semanticIntent = '';
    if (element) {
      // Build semantic intent based on element properties
      const parts: string[] = [];
      
      // Add role or tag
      if (element.role) {
        parts.push(element.role);
      } else if (element.tag) {
        parts.push(element.tag);
      }
      
      // Add text, label, placeholder, etc.
      if (element.text && element.text.trim() !== '') {
        parts.push(`with text "${element.text.trim()}"`);
      } else if (element.placeholder) {
        parts.push(`with placeholder "${element.placeholder}"`);
      } else if (element.ariaLabel) {
        parts.push(`with aria-label "${element.ariaLabel}"`);
      } else if (element.label) {
        parts.push(`with label "${element.label}"`);
      }
      
      if (parts.length > 0) {
        semanticIntent = parts.join(' ');
      } else {
        semanticIntent = `${element.tag || 'element'}`;
      }
    } else {
      // Fallback: try to infer from step description or target selector
      if (step.description) {
        // Use description if it seems relevant
        const desc = step.description.toLowerCase();
        if (desc.includes('click') || desc.includes('press') || desc.includes('tap')) {
          // Extract potential element name from description
          // This is very simplistic
          semanticIntent = `element from description: "${step.description}"`;
        } else {
          semanticIntent = step.description;
        }
      } else if (targetSelector) {
        semanticIntent = `element matching selector "${targetSelector}"`;
      } else {
        semanticIntent = `${step.block_type} action`;
      }
    }

    return {
      ...step,
      semanticIntent
    };
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

