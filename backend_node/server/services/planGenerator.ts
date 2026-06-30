import { z } from 'zod';
import { qwenJson } from '../llm/qwen.js';
import { runUiUxAudit } from './audits/uiUxAudit.js';
import { runContentAudit } from './audits/contentAudit.js';
import { runFunctionalAudit } from './audits/functionalAudit.js';
import { runFlowAudit } from './audits/flowAudit.js';
import { DiscoveryData, TestPlan } from '../models/types.js';
import { parseAccessibilityTree } from './discovery.js';

// Define the validation schemas
const ScenarioStepSchema = z.object({
  action: z.string(),
  target: z.string(),
  value: z.string().nullable(),
  assertion: z.string().nullable(),
});

const TestScenarioSchema = z.object({
  id: z.string(),
  type: z.enum(['ui_ux', 'content', 'functional', 'flow']),
  name: z.string(),
  description: z.string(),
  priority: z.enum(['high', 'medium', 'low']),
  steps: z.array(ScenarioStepSchema),
});

const TestPlanSchema = z.object({
  scenarios: z.array(TestScenarioSchema),
});

/**
 * Communicates with the local Ollama LLM to generate a validated JSON test plan.
 */
export async function generateTestPlan(data: DiscoveryData): Promise<TestPlan> {
  const elements = parseAccessibilityTree(data.snapshot);
  const scopes = data.scope || ['ui_ux', 'content', 'functional', 'flow'];
  const auditInstructions: string[] = [];

  if (scopes.includes('ui_ux')) {
    auditInstructions.push(runUiUxAudit(elements));
  }
  if (scopes.includes('content')) {
    auditInstructions.push(runContentAudit(elements));
  }
  if (scopes.includes('functional')) {
    auditInstructions.push(runFunctionalAudit(elements));
  }
  if (scopes.includes('flow')) {
    auditInstructions.push(runFlowAudit(elements));
  }

  // Format high risk elements
  const highRiskElements = data.riskScored
    .filter((el) => el.priority === 'high' || el.priority === 'medium')
    .map(
      (el) =>
        `- Element: "${el.text}" (Role: ${el.role}, Tag: ${el.tagName}, Risk Score: ${el.riskScore.toFixed(
          2
        )}, Priority: ${el.priority})`
    )
    .join('\n');

  const systemPrompt = `You are an expert QA engineer. You will receive page outline details, network logs, and ML risk scores.
Your task is to analyze this page and generate a set of target E2E test scenarios covering the requested scopes: ${scopes.join(
    ', '
  )}.

Return ONLY valid JSON matching this schema:
{
  "scenarios": [
    {
      "id": "scenario_unique_id",
      "type": "ui_ux" | "content" | "functional" | "flow",
      "name": "Human readable name",
      "description": "One sentence description",
      "priority": "high" | "medium" | "low",
      "steps": [
        { "action": "click" | "type" | "navigate" | "verify", "target": "ARIA role, text label, or css selector", "value": "value to type/select (or null)", "assertion": "expected result to assert (or null)" }
      ]
    }
  ]
}

DO NOT include any markdown fences, code blocks, or explanations. Return ONLY the raw JSON object.`;

  const userMessage = `URL: ${data.url}

Selected Scopes: ${scopes.join(', ')}

ML High Risk Elements:
${highRiskElements || 'None'}

Specific Audit Guidelines:
${auditInstructions.join('\n\n')}

User Custom Instruction:
${data.userPrompt || 'None'}

Please analyze the accessibility tree and network requests to produce the JSON test plan.`;

  return await qwenJson(systemPrompt, userMessage, TestPlanSchema);
}
