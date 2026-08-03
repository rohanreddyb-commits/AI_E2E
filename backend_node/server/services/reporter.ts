import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { z } from 'zod';
import { nanoid } from 'nanoid';
import db from '../db/sqlite.js';
import { qwenJson } from '../llm/qwen.js';
import { BugReport } from '../models/types';

dotenv.config();

const flexibleString = z.any().transform((val) => {
  if (val === null || val === undefined) {
    return '';
  }
  if (typeof val === 'string') {
    return val;
  }
  if (Array.isArray(val)) {
    return val.map((item, idx) => {
      const str = typeof item === 'object' && item !== null ? JSON.stringify(item) : String(item);
      return val.length > 1 ? `${idx + 1}. ${str}` : str;
    }).join('\n');
  }
  if (typeof val === 'object') {
    return Object.entries(val)
      .map(([k, v]) => `${k}: ${typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v)}`)
      .join('\n');
  }
  return String(val);
});

const RcaSchema = z.object({
  rootCause: flexibleString,
  steps: flexibleString,
  fix: flexibleString,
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

  let stats = {
    expected: 0,
    skipped: 0,
    unexpected: 0,
    duration: 0,
  };

  let testPlanPassed = true;
  let testCasesList: any[] = [];

  const runRow = await db.prepare('SELECT project_id FROM runs WHERE id = ?').get(runId) as any;
  const projectId: string | null = runRow?.project_id ?? null;

  if (fs.existsSync(runReportsDir)) {
    try {
      const files = fs.readdirSync(runReportsDir);
      const reportFiles = files.filter(f => f.endsWith('_report.json') || f === 'report.json');

      for (const reportFile of reportFiles) {
        const reportPath = path.join(runReportsDir, reportFile);
        try {
          const rawReport = fs.readFileSync(reportPath, 'utf8');
          const report = JSON.parse(rawReport);
          
          if (report.stats) {
            stats.expected += report.stats.expected || 0;
            stats.skipped += report.stats.skipped || 0;
            stats.unexpected += report.stats.unexpected || 0;
            stats.duration += report.stats.duration || 0;
          }

          const suites = report.suites || [];
          const failedSpecs = new Set<string>();
          const allSpecs = new Set<string>();

          // Traverse suite to collect scenario outcomes and copy videos
          async function checkSuite(suite: any) {
            if (suite.specs) {
              for (const spec of suite.specs) {
                const scenarioId = path.basename(spec.file, '.spec.ts');
                allSpecs.add(scenarioId);
                
                let status = 'passed';
                let videoUrl = '';
                let screenshots: string[] = [];
                
                for (const test of spec.tests || []) {
                  const lastResult = test.results?.[test.results.length - 1];
                  if (lastResult) {
                    if (lastResult.status === 'failed' || lastResult.status === 'timedOut') {
                      status = 'failed';
                      failedSpecs.add(scenarioId);
                    } else if (lastResult.status === 'skipped') {
                      status = 'skipped';
                    }

                    // Copy video if present
                    const videoAttachment = lastResult.attachments?.find(
                      (a: any) => a.name === 'video' || a.contentType?.startsWith('video/')
                    );
                    if (videoAttachment && videoAttachment.path && fs.existsSync(videoAttachment.path)) {
                      try {
                        const videoSrc = videoAttachment.path;
                        const videoDest = path.join(runReportsDir, `${scenarioId}.webm`);
                        fs.copyFileSync(videoSrc, videoDest);
                        videoUrl = `/reports/run-${runId}/${scenarioId}.webm`;
                      } catch (copyErr) {
                        console.error('[Reporter] Failed to copy video for scenario ' + scenarioId, copyErr);
                      }
                    }

                    // Fallback: search test-results folder if videoUrl is still empty
                    if (!videoUrl) {
                      try {
                        const testResultsDir = path.resolve(path.dirname(reportPath), '../../test-results');
                        if (fs.existsSync(testResultsDir)) {
                          const testSubdirs = fs.readdirSync(testResultsDir).filter(dir => dir.includes(`run-${runId}`));
                          for (const subdir of testSubdirs) {
                            const fullSubdir = path.join(testResultsDir, subdir);
                            if (fs.statSync(fullSubdir).isDirectory()) {
                              const webmFiles = fs.readdirSync(fullSubdir).filter(f => f.endsWith('.webm'));
                              if (webmFiles.length > 0) {
                                const videoSrc = path.join(fullSubdir, webmFiles[0]);
                                const videoDest = path.join(runReportsDir, `${scenarioId}.webm`);
                                fs.copyFileSync(videoSrc, videoDest);
                                videoUrl = `/reports/run-${runId}/${scenarioId}.webm`;
                                console.log(`[Reporter] Video recovered via fallback for scenario ${scenarioId}: ${videoUrl}`);
                                break;
                              }
                            }
                          }
                        }
                      } catch (fallbackErr: any) {
                        console.error('[Reporter] Video fallback search failed:', fallbackErr.message);
                      }
                    }

                    // Extract screenshots
                    const screenshotAttachments = lastResult.attachments?.filter(
                      (a: any) => a.name === 'screenshot' || a.contentType?.startsWith('image/')
                    ) || [];
                    for (const att of screenshotAttachments) {
                      if (att.path) {
                        try {
                          const rootDir = path.resolve(path.dirname(reportPath), '../../');
                          const relativePath = path.relative(rootDir, att.path);
                          screenshots.push(relativePath.replace(/\\/g, '/'));
                        } catch (err) {
                          console.error('[Reporter] Failed to process screenshot path:', err);
                        }
                      }
                    }
                  }
                }

                testCasesList.push({
                  testCaseId: scenarioId,
                  title: spec.title || scenarioId,
                  status,
                  videoUrl,
                  consoleUrl: fs.existsSync(path.join(runReportsDir, `${scenarioId}_console.log`)) ? `/reports/run-${runId}/${scenarioId}_console.log` : '',
                  networkUrl: fs.existsSync(path.join(runReportsDir, `${scenarioId}_network.log`)) ? `/reports/run-${runId}/${scenarioId}_network.log` : '',
                });

                // Populate test_case_reports record
                try {
                  const runTestCase = await db.prepare(`
                    SELECT id FROM run_test_cases 
                    WHERE run_id = ? AND test_case_id = ?
                  `).get(runId, scenarioId) as any;

                  if (runTestCase) {
                    const runTestCaseId = runTestCase.id;
                    const screenshotsJson = JSON.stringify(screenshots);
                    const logsUrl = fs.existsSync(path.join(runReportsDir, `${scenarioId}_console.log`)) ? `/reports/run-${runId}/${scenarioId}_console.log` : '';
                    const networkLogsUrl = fs.existsSync(path.join(runReportsDir, `${scenarioId}_network.log`)) ? `/reports/run-${runId}/${scenarioId}_network.log` : '';

                    const existingReport = await db.prepare(`
                      SELECT id FROM test_case_reports 
                      WHERE run_test_case_id = ?
                    `).get(runTestCaseId) as any;

                    if (existingReport) {
                      await db.prepare(`
                        UPDATE test_case_reports
                        SET screenshots = ?, video_path = ?, logs_path = ?, playwright_report_path = ?, network_logs_path = ?
                        WHERE id = ?
                      `).run(screenshotsJson, videoUrl, logsUrl, reportPath, networkLogsUrl, existingReport.id);
                    } else {
                      const reportId = nanoid();
                      await db.prepare(`
                        INSERT INTO test_case_reports (id, run_test_case_id, screenshots, video_path, logs_path, playwright_report_path, network_logs_path)
                        VALUES (?, ?, ?, ?, ?, ?, ?)
                      `).run(reportId, runTestCaseId, screenshotsJson, videoUrl, logsUrl, reportPath, networkLogsUrl);
                    }
                    console.log(`[Reporter] Populated test_case_reports for testcase "${scenarioId}"`);

                    // Register fine-grained artifact rows (Feature 3: artifact management),
                    // independent of the whole-report download that already existed.
                    try {
                      if (projectId) {
                        await db.prepare('DELETE FROM artifacts WHERE run_test_case_id = ?').run(runTestCaseId);
                        const insertArtifact = db.prepare(`
                          INSERT INTO artifacts
                            (id, project_id, run_id, run_test_case_id, test_case_id, artifact_type, capture_phase, step_index, step_description, file_path, mime_type)
                          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        `);
                        screenshots.forEach((screenshotPath, idx) => {
                          const isLast = idx === screenshots.length - 1;
                          const phase = status === 'failed' && isLast ? 'failure' : isLast ? 'final_state' : 'step';
                          insertArtifact.run(
                            nanoid(), projectId, runId, runTestCaseId, scenarioId, 'screenshot', phase,
                            idx, `${scenarioId} step ${idx + 1}`, screenshotPath, 'image/png'
                          );
                        });
                        if (videoUrl) {
                          insertArtifact.run(
                            nanoid(), projectId, runId, runTestCaseId, scenarioId, 'video', 'final_state',
                            null, `${scenarioId} execution recording`, videoUrl, 'video/webm'
                          );
                        }
                      }
                    } catch (artErr: any) {
                      console.error('[Reporter] Failed to register artifacts:', artErr.message);
                    }
                  }
                } catch (repErr: any) {
                  console.error('[Reporter] Failed to populate test_case_reports:', repErr.message);
                }
              }
            }
            if (suite.suites) {
              for (const subSuite of suite.suites) {
                await checkSuite(subSuite);
              }
            }
          }

          for (const suite of suites) {
            await checkSuite(suite);
          }

          // Update individual scenario statuses in DB
          for (const scenarioId of allSpecs) {
            const status = failedSpecs.has(scenarioId) ? 'failed' : 'completed';
            try {
              await db.prepare(`
                UPDATE run_test_cases
                SET status = ?, finished_at = CURRENT_TIMESTAMP
                WHERE run_id = ? AND test_case_id = ?
              `).run(status, runId, scenarioId);
              console.log(`[Reporter] Updated run_test_cases status to "${status}" for testcase "${scenarioId}"`);
            } catch (dbErr: any) {
              console.error(`[Reporter] Failed to update run_test_cases status:`, dbErr.message);
            }
          }

          if (failedSpecs.size > 0 || (report.errors && report.errors.length > 0)) {
            testPlanPassed = false;
            await generateBugReport(runId, reportPath);
          }
        } catch (e) {
          console.error(`Failed to process report file ${reportFile} for run ${runId}:`, e);
        }
      }
    } catch (e) {
      console.error(`Failed to process report directory for run ${runId}:`, e);
    }
  }

  const status = (exitCode === 0 && testPlanPassed) ? 'completed' : 'failed';
  const completedAt = new Date().toISOString();
  const summaryJson = JSON.stringify({
    stats,
    exitCode,
    passed: exitCode === 0 && testPlanPassed,
    testCases: testCasesList
  });

  await db.prepare(`
    UPDATE runs
    SET status = ?, completed_at = ?, summary_json = ?
    WHERE id = ?
  `).run(status, completedAt, summaryJson, runId);

  // Generate consolidated report
  try {
    const bugReports = await db.prepare('SELECT test_name, root_cause, fix FROM bug_reports WHERE run_id = ?').all(runId) as any[];
    
    let executiveSummary = `Execution completed. Total tests: ${testCasesList.length}. Passed: ${testCasesList.filter(t => t.status === 'passed').length}, Failed: ${testCasesList.filter(t => t.status === 'failed').length}.`;
    let aiInsights = "All tests passed successfully. No anomalies detected.";
    let rootCauseAnalysis = "No failures detected.";
    let recommendations = "System is stable. Maintain current test coverage.";

    if (bugReports.length > 0) {
      executiveSummary = `Execution completed with failures. Total tests: ${testCasesList.length}. Passed: ${testCasesList.filter(t => t.status === 'passed').length}, Failed: ${bugReports.length}.`;
      aiInsights = `Detected ${bugReports.length} test failures. Specific issues were found in: ${bugReports.map(b => b.test_name).join(', ')}.`;
      rootCauseAnalysis = bugReports.map(b => `Test: ${b.test_name}\nRoot Cause: ${b.root_cause}`).join('\n\n');
      recommendations = bugReports.map(b => `Test: ${b.test_name}\nSuggested Fix: ${b.fix}`).join('\n\n');

      try {
        const systemPrompt = `You are an expert QA director. Analyze the following QA test execution run results and failed test bug reports.
Produce a consolidated executive report in JSON format matching this schema:
{
  "executiveSummary": "A high-level summary of the run outcome and overall status.",
  "aiInsights": "Strategic QA insights, patterns detected, or systemic risks.",
  "rootCauseAnalysis": "Aggregated root cause analysis of the failure points.",
  "recommendations": "Actionable engineering recommendations to fix the identified bugs."
}`;
        const userMessage = `Test Cases: ${JSON.stringify(testCasesList)}
Bug Reports: ${JSON.stringify(bugReports)}
Stats: ${JSON.stringify(stats)}`;
        
        const ReportSchema = z.object({
          executiveSummary: flexibleString,
          aiInsights: flexibleString,
          rootCauseAnalysis: flexibleString,
          recommendations: flexibleString
        });
        
        const rca = await qwenJson(systemPrompt, userMessage, ReportSchema);
        executiveSummary = rca.executiveSummary;
        aiInsights = rca.aiInsights;
        rootCauseAnalysis = rca.rootCauseAnalysis;
        recommendations = rca.recommendations;
      } catch (llmErr) {
        console.error('[Reporter] LLM Consolidated report generation failed, using fallback:', llmErr);
      }
    } else if (testCasesList.length > 0) {
      try {
        const systemPrompt = `You are an expert QA director. Summarize this successful QA test run in JSON format matching this schema:
{
  "executiveSummary": "A high-level summary of the successful run.",
  "aiInsights": "Strategic QA insights or notes on success.",
  "rootCauseAnalysis": "Statement confirming no failures occurred.",
  "recommendations": "Suggested next steps for QA expansion or regression testing."
}`;
        const userMessage = `Test Cases: ${JSON.stringify(testCasesList)}
Stats: ${JSON.stringify(stats)}`;

        const ReportSchema = z.object({
          executiveSummary: flexibleString,
          aiInsights: flexibleString,
          rootCauseAnalysis: flexibleString,
          recommendations: flexibleString
        });

        const rca = await qwenJson(systemPrompt, userMessage, ReportSchema);
        executiveSummary = rca.executiveSummary;
        aiInsights = rca.aiInsights;
        rootCauseAnalysis = rca.rootCauseAnalysis;
        recommendations = rca.recommendations;
      } catch (llmErr) {
        console.error('[Reporter] LLM Consolidated report generation failed for success, using fallback:', llmErr);
      }
    }

    const reportId = nanoid();
    const passCount = testCasesList.filter(t => t.status === 'passed').length;
    const failCount = testCasesList.filter(t => t.status === 'failed').length;
    const skippedCount = testCasesList.filter(t => t.status === 'skipped').length;
    const coverageJson = JSON.stringify({ total: testCasesList.length, passed: passCount });

    await db.prepare(`
      INSERT INTO consolidated_reports (id, run_id, executive_summary, pass_count, fail_count, skipped_count, coverage, ai_insights, root_cause_analysis, recommendations)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(reportId, runId, executiveSummary, passCount, failCount, skippedCount, coverageJson, aiInsights, rootCauseAnalysis, recommendations);

    console.log(`[Reporter] Consolidated report generated with ID ${reportId} for run ${runId}`);
  } catch (conErr: any) {
    console.error('[Reporter] Failed to generate consolidated report entry:', conErr.message);
  }

  console.log(`[Reporter] Run ${runId} finalized. Status: ${status}`);
}
