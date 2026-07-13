import { generateCompletion } from '../utils/ai.js';

export async function analyzeRequirements(rawText: string): Promise<any> {
  const systemPrompt = `You are a QA Architect. Your job is to extract a structured analysis from the provided raw requirements text.
  
Output strictly valid JSON with no markdown formatting. Schema:
{
  "modules": [{"name": "string", "description": "string"}],
  "features": [{"name": "string", "module": "string", "description": "string"}],
  "actors": [{"name": "string", "description": "string"}],
  "roles": [{"name": "string", "permissions": ["string"]}],
  "permissions": ["string"],
  "business_rules": [{"rule": "string", "context": "string"}],
  "edge_cases": [{"scenario": "string", "impact": "string"}],
  "dependencies": ["string"],
  "integrations": [{"name": "string", "purpose": "string"}],
  "validations": [{"field": "string", "rule": "string"}],
  "error_scenarios": [{"trigger": "string", "expected_behavior": "string"}]
}
`;

  try {
    const content = await generateCompletion(systemPrompt, `Raw Requirements:\n\n${rawText}`, true);
    return JSON.parse(content);
  } catch (error) {
    console.error('Failed to analyze requirements:', error);
    throw new Error('Failed to analyze requirements');
  }
}
