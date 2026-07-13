import { generateCompletion } from '../../utils/ai.js';

export async function generateVisualFlow(
  testCase: any,
  url: string,
  discoveryModel: any
) {
  const interactiveSummary = discoveryModel ? JSON.stringify(discoveryModel.interactiveElements || {}, null, 2) : 'No discovery data';

  const systemPrompt = `You are a visual test architect. Your goal is to map a QA test case into a sequence of visual automation steps.
Keep the flow linear and match selectors to the target elements provided.
Use only these block types:
- 'navigate': To load a web URL. 'target_selector' is null, 'value' is the URL.
- 'click': Click a button or link. Provide 'target_selector' (valid css or role).
- 'type': Type text in an input. Provide 'target_selector' and 'value' (text to type).
- 'verify': Verify an assertion. Provide 'target_selector' and 'assertion' (e.g. 'visible' or text content).
- 'screenshot': Capture screenshot. 'target_selector' is null, 'value' is optional title.
- 'wait': Pause execution. 'value' is duration in ms.
- 'custom_ai': Execute a complex semantic instruction (e.g. 'Choose a video thumbnail containing MrBeast').

CRITICAL RULES:
1. E2E Interaction Correctness: When typing into an input box (like a search bar or text input) using the 'type' block, you MUST explicitly submit the query/form afterwards. Either add a 'click' block on the corresponding submit/search button, or add a 'click' block on the button that triggers the action. Never assume that typing alone executes a search or submits a form.
2. Selector Quality: Prefer using IDs (e.g. '#search-icon-button') or robust semantic elements over generic class names (e.g. '.search-icon-button' or '.video-title'). If an ID is present in the discovered elements inventory, use it. If not, use semantic attributes.
3. Form/Search Submission: Any step that types a query into a search field or text input (\`actionType: 'type'\`) must be immediately followed by a submission action before clicking any dynamic results. This must be done either by clicking the corresponding search button or appending a \`.press('Enter')\` action to the locator.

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
}`;

  const userMessage = `URL: ${url}
Test Case details:
- Title: ${testCase.title}
- Description: ${testCase.description}

Discovered elements available:
${interactiveSummary}

Please decompose this test case into visual nodes.`;

  try {
    const content = await generateCompletion(systemPrompt, userMessage, true);
    return JSON.parse(content);
  } catch (error) {
    console.error('[FlowGenerator] Error generating workflow:', error);
    throw error;
  }
}
