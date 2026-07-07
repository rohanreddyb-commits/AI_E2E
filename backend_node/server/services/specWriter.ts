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

function compileScenarioToPlaywright(scenario: TestScenario): string {
  const codeLines: string[] = [];
  if (!scenario.steps || !Array.isArray(scenario.steps)) return '';
  
  for (const step of scenario.steps) {
    if (!step) continue;
    let locator = `page.locator('${step.target.replace(/'/g, "\\'")}')`;
    
    // Parse selector elements or labels
    if (step.target.startsWith('button') || step.target.startsWith('input') || step.target.startsWith('a[') || step.target.startsWith('.')) {
      locator = `page.locator('${step.target.replace(/'/g, "\\'")}')`;
    } else if (step.target.startsWith('"') || step.target.startsWith("'") || /^[a-zA-Z0-9\s]+$/.test(step.target)) {
      const cleanVal = step.target.replace(/['"]/g, '');
      locator = `page.getByText('${cleanVal.replace(/'/g, "\\'")}')`;
    }
    
    if (step.action === 'navigate') {
      const urlVal = step.value || step.target;
      codeLines.push(`await page.goto('${urlVal.replace(/'/g, "\\'")}');`);
    } else if (step.action === 'click') {
      codeLines.push(`await ${locator}.click();`);
    } else if (step.action === 'type') {
      codeLines.push(`await ${locator}.fill('${(step.value || '').replace(/'/g, "\\'")}');`);
    } else if (step.action === 'verify') {
      if (step.assertion) {
        codeLines.push(`await expect(${locator}).toHaveText('${step.assertion.replace(/'/g, "\\'")}');`);
      } else {
        codeLines.push(`await expect(${locator}).toBeVisible();`);
      }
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

