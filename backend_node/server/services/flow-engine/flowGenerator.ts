import { z } from 'zod';
import { qwenJson } from '../../llm/qwen.js';

const FlowStepGenerationSchema = z.object({
  block_type: z.enum([
    'navigate', 'click', 'type', 'verify', 'login', 'screenshot',
    'upload_file', 'download_file', 'javascript', 'wait', 'api_call',
    'loop', 'condition', 'variable', 'extract_text', 'store_value',
    'compare', 'custom_ai'
  ]),
  description: z.string(),
  target_selector: z.string().nullable(),
  value: z.union([z.string(), z.number()]).transform(val => String(val)).nullable(),
  assertion: z.union([z.string(), z.number()]).transform(val => String(val)).nullable(),
});

const GeneratedFlowSchema = z.object({
  flowName: z.string(),
  description: z.string(),
  steps: z.array(FlowStepGenerationSchema),
});

export type GeneratedFlow = z.infer<typeof GeneratedFlowSchema>;

/**
 * Uses Qwen to construct a step-by-step interactive visual flow from a plan scenario.
 */
export async function generateVisualFlow(
  scenario: any,
  url: string,
  discoveryModel: any
): Promise<GeneratedFlow> {
  const interactiveSummary = JSON.stringify(discoveryModel.interactiveElements || {}, null, 2);

  const systemPrompt = `You are a visual test architect. Your goal is to map a QA test scenario into a sequence of visual automation steps.
Keep the flow linear and match selectors to the target elements provided.
Use only these block types:
- 'navigate': To load a web URL. 'target_selector' is null, 'value' is the URL.
- 'click': Click a button or link. Provide 'target_selector' (valid css or role).
- 'type': Type text in an input. Provide 'target_selector' and 'value' (text to type).
- 'verify': Verify an assertion. Provide 'target_selector' and 'assertion' (e.g. 'visible' or text content).
- 'screenshot': Capture screenshot. 'target_selector' is null, 'value' is optional title.
- 'wait': Pause execution. 'value' is duration in ms.
- 'custom_ai': Execute a complex semantic instruction (e.g. 'Choose a video thumbnail containing MrBeast').

Return ONLY a valid JSON object matching this schema:
{
  "flowName": "Readable flow name",
  "description": "Short flow explanation",
  "steps": [
    {
      "block_type": "navigate" | "click" | "type" | "verify" | "screenshot" | "wait" | "custom_ai",
      "description": "Clear step description",
      "target_selector": "CSS selector, ID, or text element",
      "value": "string value or null",
      "assertion": "string assertion or null"
    }
  ]
}
DO NOT include markdown backticks or commentary in response. Return ONLY raw JSON.`;

  const userMessage = `URL: ${url}
Scenario Plan details:
- Name: ${scenario.name}
- Preconditions: ${JSON.stringify(scenario.preconditions)}
- Assertions: ${JSON.stringify(scenario.assertions)}

Discovered elements available:
${interactiveSummary}

Please decompose this scenario into visual nodes.`;

  return await qwenJson(systemPrompt, userMessage, GeneratedFlowSchema);
}
