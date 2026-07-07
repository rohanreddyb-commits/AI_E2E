import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { z } from 'zod';
import { nanoid } from 'nanoid';
import db from '../db/postgres.js';
import { qwenJson } from '../llm/qwen.js';
import { BugReport } from '../models/types.js';

dotenv.config();

const RcaSchema = z.object({
  rootCause: z.string(),
  steps: z.union([z.string(), z.array(z.string())]).transform((val) =>
    Array.isArray(val) ? val.map((s, i) => `${i + 1}. ${s}`).join('\n') : val
  ),
  fix: z.string(),
});

/**
 * Performs Root Cause Analysis (RCA) on failed tests using Qwen and records bug reports.
 */
export async function generateBugReport(runId: string, playwrightReportPath: string): Promise<BugReport[]> {
  if (!fs.existsSync(playwrightReportPath)) {
    console.error(`Playwright report file not found at ${playwrightReportPath}`);
    return [];
  }

  const rawReport = fs.readFileSync(playwrightReportPath, 'utf8');
  let report: any;
  try {
    report = JSON.parse(rawReport);
  } catch (e) {
    console.error("Failed to parse Playwright report JSON:", e);
    return [];
  }

  const bugReports: BugReport[] = [];
  const suites = report.suites || [];

  // Helper to recursively collect failed tests from the suite hierarchy
  function findFailedTests(suite: any, list: any[] = []) {
    if (suite.specs) {
      for (const spec of suite.specs) {
        for (const test of spec.tests || []) {
          const isFailed = test.results?.some((r: any) => r.status === 'failed' || r.status === 'timedOut');
          if (isFailed) {
            list.push({ spec, test });
          }
        }
      }
    }
    if (suite.suites) {
      for (const subSuite of suite.suites) {
        findFailedTests(subSuite, list);
      }
    }
    return list;
  }

  const failedTests: any[] = [];
  for (const suite of suites) {
    findFailedTests(suite, failedTests);
  }

  for (const { spec, test } of failedTests) {
    const testName = spec.title || test.projectName || 'Unknown Test';
    const lastResult = test.results?.[test.results.length - 1];
    const errorMessage = lastResult?.error?.message || 'Unknown error';
    const errorStack = lastResult?.error?.stack || '';

    // Extract screenshot path if available
    let screenshotPath: string | null = null;
    const screenshotAttachment = lastResult?.attachments?.find(
      (a: any) => a.name === 'screenshot' || a.contentType?.startsWith('image/')
    );
    if (screenshotAttachment && screenshotAttachment.path) {
      const absPath = screenshotAttachment.path;
      // Get path relative to the backend root directory (e.g. backend_node/)
      const rootDir = path.resolve(path.dirname(playwrightReportPath), '../../');
      const relativePath = path.relative(rootDir, absPath);
      screenshotPath = relativePath.replace(/\\/g, '/');
    }

    // Try to load the corresponding spec file code for context
    let specCode = '';
    const specFileRelative = spec.file;
    if (specFileRelative) {
      try {
        const fullSpecPath = path.resolve(path.dirname(playwrightReportPath), '../../', specFileRelative);
        if (fs.existsSync(fullSpecPath)) {
          specCode = fs.readFileSync(fullSpecPath, 'utf8');
        }
      } catch (e) {
        console.error(`Failed to read spec file ${specFileRelative}:`, e);
      }
    }

    console.log(`Running Root Cause Analysis (RCA) for failed test: "${testName}"...`);
    const systemPrompt = `You are a senior QA engineer performing Root Cause Analysis (RCA) on a failed Playwright test.
Analyze the test code, error details, and stack trace to identify the root cause, steps to reproduce, and recommended fix.
Return ONLY valid JSON matching this schema:
{
  "rootCause": "One sentence summary of the root cause.",
  "steps": "Bullet-point steps to reproduce the issue.",
  "fix": "Recommended code or styling fix to resolve the issue."
}
Do NOT return markdown backticks or commentary. Only return the raw JSON object.`;

    const userMessage = `Test Name: ${testName}
Spec File Code:
${specCode || 'Not available'}

Error Message:
${errorMessage}

Error Stack Trace:
${errorStack}
`;

    let rcaResult = {
      rootCause: `Test failed with error: ${errorMessage.split('\n')[0]}`,
      steps: `1. Run playwright test for ${testName}`,
      fix: 'Inspect element locators and page content.',
    };

    try {
      rcaResult = await qwenJson(systemPrompt, userMessage, RcaSchema);
    } catch (e) {
      console.error(`LLM RCA analysis failed for test "${testName}":`, e);
    }

    const bugReport: BugReport = {
      id: nanoid(),
      runId,
      testName,
      rootCause: rcaResult.rootCause,
      steps: rcaResult.steps,
      fix: rcaResult.fix,
      screenshotPath,
    };

    // Store in DB
    await db.prepare(`
      INSERT INTO bug_reports (id, run_id, test_name, root_cause, steps, fix, screenshot_path)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      bugReport.id,
      bugReport.runId,
      bugReport.testName,
      bugReport.rootCause,
      bugReport.steps,
      bugReport.fix,
      bugReport.screenshotPath
    );

    bugReports.push(bugReport);
  }

  // Check for compile-time or syntax errors
  const reportErrors = report.errors || [];
  if (reportErrors.length > 0 && failedTests.length === 0) {
    for (const err of reportErrors) {
      const testName = err.location ? path.basename(err.location.file) : 'Compilation Error';
      const errorMessage = err.message || 'Syntax or compilation error';
      
      console.log(`Running Root Cause Analysis (RCA) for compilation error: "${testName}"...`);
      const systemPrompt = `You are a senior QA engineer performing Root Cause Analysis (RCA) on a Playwright compilation or syntax error.
Identify the root cause, steps to reproduce, and recommended fix.
Return ONLY valid JSON matching this schema:
{
  "rootCause": "One sentence summary of the compile failure.",
  "steps": "Steps to trigger the compile run.",
  "fix": "Recommended fix to the spec file syntax to compile correctly."
}
Do NOT return markdown backticks or commentary. Only return the raw JSON object.`;

      const userMessage = `Compilation File: ${err.location ? err.location.file : 'Unknown'}
Error Message:
${errorMessage}`;

      let rcaResult = {
        rootCause: `Spec compilation failed: ${errorMessage.split('\n')[0]}`,
        steps: '1. Run npx playwright test',
        fix: 'Fix the syntax or import in the generated spec file.'
      };

      try {
        rcaResult = await qwenJson(systemPrompt, userMessage, RcaSchema);
      } catch (e) {
        console.error(`LLM RCA analysis failed for compilation error "${testName}":`, e);
      }

      const bugReport: BugReport = {
        id: nanoid(),
        runId,
        testName,
        rootCause: rcaResult.rootCause,
        steps: rcaResult.steps,
        fix: rcaResult.fix,
        screenshotPath: null,
      };

      await db.prepare(`
        INSERT INTO bug_reports (id, run_id, test_name, root_cause, steps, fix, screenshot_path)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        bugReport.id,
        bugReport.runId,
        bugReport.testName,
        bugReport.rootCause,
        bugReport.steps,
        bugReport.fix,
        bugReport.screenshotPath
      );

      bugReports.push(bugReport);
    }
  }

  return bugReports;
}

/**
 * Finalizes run results, writes to SQLite DB, and processes bug reports.
 */
export async function finalizeRun(runId: string, exitCode: number): Promise<void> {
  const reportsDir = process.env.REPORTS_DIR ?? './reports';
  const runReportsDir = path.resolve(reportsDir, `run-${runId}`);
  const reportPath = path.join(runReportsDir, 'report.json');

  let stats = {
    expected: 0,
    skipped: 0,
    unexpected: 0,
    duration: 0,
  };

  let testPlanPassed = true;

  if (fs.existsSync(reportPath)) {
    try {
      const rawReport = fs.readFileSync(reportPath, 'utf8');
      const report = JSON.parse(rawReport);
      stats = report.stats || stats;

      const suites = report.suites || [];
      const failedSpecs = new Set<string>();
      const allSpecs = new Set<string>();

      // Traverse suite to collect scenario outcomes
      function checkSuite(suite: any) {
        if (suite.specs) {
          for (const spec of suite.specs) {
            const scenarioId = path.basename(spec.file, '.spec.ts');
            allSpecs.add(scenarioId);
            const isFailed = spec.tests?.some((t: any) =>
              t.results?.some((r: any) => r.status === 'failed' || r.status === 'timedOut')
            );
            if (isFailed) {
              failedSpecs.add(scenarioId);
            }
          }
        }
        if (suite.suites) {
          for (const subSuite of suite.suites) {
            checkSuite(subSuite);
          }
        }
      }

      for (const suite of suites) {
        checkSuite(suite);
      }

      // Update individual scenario statuses in DB
      for (const scenarioId of allSpecs) {
        const status = failedSpecs.has(scenarioId) ? 'failed' : 'completed';
        await db.prepare(`
          UPDATE scenarios
          SET status = ?
          WHERE id = ? AND run_id = ?
        `).run(status, scenarioId, runId);
      }

      if (failedSpecs.size > 0 || (report.errors && report.errors.length > 0)) {
        testPlanPassed = false;
        await generateBugReport(runId, reportPath);
      }
    } catch (e) {
      console.error(`Failed to process report.json for run ${runId}:`, e);
    }
  }

  const status = (exitCode === 0 && testPlanPassed) ? 'completed' : 'failed';
  const completedAt = new Date().toISOString();
  const summaryJson = JSON.stringify({
    stats,
    exitCode,
    passed: exitCode === 0 && testPlanPassed,
  });

  await db.prepare(`
    UPDATE runs
    SET status = ?, completed_at = ?, summary_json = ?
    WHERE id = ?
  `).run(status, completedAt, summaryJson, runId);

  console.log(`[Reporter] Run ${runId} finalized. Status: ${status}`);
}
