import { z } from 'zod';
import { qwenJson } from '../llm/qwen.js';
import { runUiUxAudit } from './audits/uiUxAudit.js';
import { runContentAudit } from './audits/contentAudit.js';
import { runFunctionalAudit } from './audits/functionalAudit.js';
import { runFlowAudit } from './audits/flowAudit.js';
import { DiscoveryData, TestPlan } from '../models/types.js';
import { parseAccessibilityTree } from './discovery.js';

// Define the validation schemas for the new QA Plan Vision
const TestScenarioSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  priority: z.enum(['high', 'medium', 'low']),
  type: z.enum(['ui_ux', 'content', 'functional', 'flow']),
  happyPath: z.boolean(),
  preconditions: z.array(z.string()),
  assertions: z.array(z.string()),
});

const QAPlanSchema = z.object({
  featureName: z.string(),
  businessGoal: z.string(),
  testObjective: z.string(),
  preconditions: z.array(z.string()),
  scenarios: z.array(TestScenarioSchema),
});

export type QAPlan = z.infer<typeof QAPlanSchema>;

/**
 * Communicates with Ollama/Qwen to generate a structured QA Test Plan.
 */
export async function generateTestPlan(
  url: string,
  discoveryModel: any,
  userPrompt: string
): Promise<QAPlan> {
  const interactiveSummary = JSON.stringify(discoveryModel.interactiveElements || {}, null, 2);

  const systemPrompt = `You are an expert QA Engineer. Your task is to analyze a web application's interactive elements and a user's testing requirement to produce a structured, high-level QA Test Plan.
Do NOT write code or Playwright locators yet. Think about preconditions, verification points, happy paths, and edge cases.
Return ONLY valid JSON matching this schema:
{
  "featureName": "Name of the feature being tested",
  "businessGoal": "Why this feature is valuable to the business",
  "testObjective": "What QA aims to verify",
  "preconditions": ["System precondition 1", "System precondition 2"],
  "scenarios": [
    {
      "id": "scenario_unique_id",
      "name": "Readable scenario name",
      "description": "Short scenario summary",
      "priority": "high" | "medium" | "low",
      "type": "ui_ux" | "content" | "functional" | "flow",
      "happyPath": true,
      "preconditions": ["Scenario precondition 1"],
      "assertions": ["Verification check 1", "Verification check 2"]
    }
  ]
}
DO NOT include any markdown formatting, backticks, or text comments in the response. Return ONLY raw JSON.`;

  const userMessage = `URL: ${url}

Application Interactive Elements:
${interactiveSummary}

User Requirement / Focus Instructions:
"${userPrompt}"

Please output the QA Test Plan.`;

  return await qwenJson(systemPrompt, userMessage, QAPlanSchema);
}
