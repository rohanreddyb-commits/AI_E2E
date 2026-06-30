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

test.describe('${scenario.name.replace(/'/g, "\\'")}', () => {
  test('${scenario.id}', async ({ page }) => {
    ${generatedCode.split('\n').join('\n    ')}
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

/**
 * Calls Qwen to synthesize Playwright test code statements based on the JSON scenario.
 */
export async function generateSpecCode(scenario: TestScenario): Promise<string> {
  const systemPrompt = `You are a senior Playwright TypeScript engineer. Convert the given test scenario JSON into valid Playwright Test syntax.
Use standard modern Playwright locators such as page.getByRole(), page.getByLabel(), page.getByPlaceholder(), page.getByText(), or page.locator() based on the step target.

Assert rules:
- ONLY use standard Playwright assertions such as expect(locator).toBeVisible(), expect(locator).toBeHidden(), expect(locator).toHaveText('string'), or expect(locator).toHaveValue('string').
- DO NOT use non-existent or custom assertion methods (e.g. do NOT use toHaveHeight, toHaveWidth, toHavegrabbable, toBeAbove, etc.).
- If you need to verify size or coordinates, get the bounding box first, for example:
  const box = await page.locator('selector').boundingBox();
  expect(box).not.toBeNull();
  expect(box!.width).toBeGreaterThan(43);

Return ONLY the test function body as a string — no imports, no test.describe or test() wrappers, and no markdown backticks. Just return the executable statements directly.`;

  const userMessage = JSON.stringify(scenario, null, 2);
  const rawCode = await qwenGenerate(systemPrompt, userMessage);

  // Clean markdown block wrappers if present
  let cleanCode = rawCode.trim();
  if (cleanCode.startsWith('```')) {
    const firstNewline = cleanCode.indexOf('\n');
    if (firstNewline !== -1) {
      cleanCode = cleanCode.slice(firstNewline + 1);
    } else {
      cleanCode = cleanCode.replace(/^```[a-zA-Z]*/, '');
    }
  }
  if (cleanCode.endsWith('```')) {
    cleanCode = cleanCode.slice(0, -3);
  }

  return cleanCode.trim();
}
