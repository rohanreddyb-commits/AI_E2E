import { chromium } from 'playwright';
import ExcelJS from 'exceljs';
import { nanoid } from 'nanoid';
import db from '../db/sqlite.js';
import { buildRunReportHtml } from './reportHtmlBuilder.js';
import type { RtmResult } from './rtmEngine.js';

export interface ExportResult {
  buffer: Buffer;
  filename: string;
  contentType: string;
}

async function htmlToPdfBuffer(html: string): Promise<Buffer> {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle' });
    const pdf = await page.pdf({ format: 'A4', printBackground: true, margin: { top: '16px', bottom: '16px' } });
    return pdf;
  } finally {
    await browser.close();
  }
}

async function fetchRunExportData(runId: string) {
  const run = await db.prepare('SELECT * FROM runs WHERE id = ?').get(runId) as any;
  if (!run) throw new Error('Run not found');

  const project = await db.prepare('SELECT * FROM projects WHERE id = ?').get(run.project_id) as any;
  const consolidated = await db.prepare('SELECT * FROM consolidated_reports WHERE run_id = ?').get(runId) as any;

  const testCases = await db.prepare(`
    SELECT rtc.*, tc.title as test_case_title, tc.priority
    FROM run_test_cases rtc
    JOIN test_cases tc ON rtc.test_case_id = tc.id
    WHERE rtc.run_id = ?
    ORDER BY rtc.sequence_order ASC
  `).all(runId) as any[];

  const healingEvents: any[] = [];
  const artifacts: any[] = [];
  for (const tc of testCases) {
    const report = await db.prepare('SELECT * FROM test_case_reports WHERE run_test_case_id = ?').get(tc.id) as any;
    if (report?.healed_selectors) {
      const events = typeof report.healed_selectors === 'string' ? JSON.parse(report.healed_selectors) : report.healed_selectors;
      for (const ev of events || []) healingEvents.push({ ...ev, testCase: tc.test_case_title });
    }
  }
  const artifactRows = await db.prepare('SELECT * FROM artifacts WHERE run_id = ?').all(runId) as any[];
  artifacts.push(...artifactRows);

  const rtm = await db.prepare(`
    SELECT tcr.requirement_id, rc.req_key, rc.title as requirement_title, tc.title as test_case_title, rtc.status
    FROM run_test_cases rtc
    JOIN test_cases tc ON tc.id = rtc.test_case_id
    JOIN test_case_requirements tcr ON tcr.test_case_id = tc.id
    JOIN requirements_catalog rc ON rc.id = tcr.requirement_id
    WHERE rtc.run_id = ?
  `).all(runId) as any[];

  return { run, project, consolidated, testCases, healingEvents, artifacts, rtm };
}

export async function generateRunReportExport(runId: string, format: 'pdf' | 'xlsx'): Promise<ExportResult> {
  if (format === 'pdf') {
    const html = await buildRunReportHtml(runId);
    const buffer = await htmlToPdfBuffer(html);
    await recordExport(runId, 'pdf');
    return { buffer, filename: `execution-report-${runId}.pdf`, contentType: 'application/pdf' };
  }

  const data = await fetchRunExportData(runId);
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Unisys Agentic Testing Platform';
  workbook.created = new Date(0); // deterministic; real timestamp isn't load-bearing for this file

  const summarySheet = workbook.addWorksheet('Executive Summary');
  summarySheet.columns = [{ header: 'Field', key: 'field', width: 28 }, { header: 'Value', key: 'value', width: 70 }];
  summarySheet.addRows([
    { field: 'Project', value: data.project?.name ?? 'Unknown' },
    { field: 'Environment', value: data.project?.environment ?? 'N/A' },
    { field: 'Browsers', value: data.project?.browsers ?? 'N/A' },
    { field: 'Run ID', value: data.run.id },
    { field: 'Execution Date', value: data.run.started_at ?? 'N/A' },
    { field: 'Status', value: data.run.status },
    { field: 'Executive Summary', value: data.consolidated?.executive_summary ?? 'N/A' },
    { field: 'AI Insights', value: data.consolidated?.ai_insights ?? 'N/A' }
  ]);

  const statsSheet = workbook.addWorksheet('Execution Statistics');
  statsSheet.columns = [{ header: 'Metric', key: 'metric', width: 28 }, { header: 'Value', key: 'value', width: 20 }];
  const passed = data.testCases.filter(t => t.status === 'passed' || t.status === 'completed').length;
  const failed = data.testCases.filter(t => t.status === 'failed').length;
  const skipped = data.testCases.filter(t => t.status === 'skipped').length;
  const durationMs = data.run.started_at && data.run.finished_at
    ? new Date(data.run.finished_at).getTime() - new Date(data.run.started_at).getTime()
    : null;
  statsSheet.addRows([
    { metric: 'Total Tests', value: data.testCases.length },
    { metric: 'Passed', value: passed },
    { metric: 'Failed', value: failed },
    { metric: 'Skipped', value: skipped },
    { metric: 'Execution Duration (ms)', value: durationMs ?? 'N/A' }
  ]);

  const healingSheet = workbook.addWorksheet('Self-Healing Analytics');
  healingSheet.columns = [
    { header: 'Test Case', key: 'testCase', width: 30 },
    { header: 'Original Selector', key: 'originalSelector', width: 30 },
    { header: 'Healed Selector', key: 'healedSelector', width: 30 },
    { header: 'Confidence', key: 'confidence', width: 12 },
    { header: 'Explanation', key: 'explanation', width: 50 }
  ];
  for (const ev of data.healingEvents) {
    healingSheet.addRow({
      testCase: ev.testCase, originalSelector: ev.originalSelector, healedSelector: ev.healedSelector,
      confidence: ev.confidenceScore ?? ev.confidence ?? '', explanation: ev.explanation ?? ''
    });
  }
  const componentCounts = new Map<string, number>();
  for (const ev of data.healingEvents) {
    const key = ev.originalSelector || 'unknown';
    componentCounts.set(key, (componentCounts.get(key) ?? 0) + 1);
  }
  healingSheet.addRow([]);
  healingSheet.addRow(['Total Heal Events', data.healingEvents.length]);
  const mostHealed = [...componentCounts.entries()].sort((a, b) => b[1] - a[1])[0];
  healingSheet.addRow(['Most Frequently Healed Component', mostHealed ? `${mostHealed[0]} (${mostHealed[1]}x)` : 'N/A']);

  const aiSheet = workbook.addWorksheet('AI Analysis');
  aiSheet.columns = [{ header: 'Category', key: 'category', width: 24 }, { header: 'Detail', key: 'detail', width: 90 }];
  aiSheet.addRows([
    { category: 'Root Cause Analysis', detail: data.consolidated?.root_cause_analysis ?? 'N/A' },
    { category: 'Recommendations', detail: data.consolidated?.recommendations ?? 'N/A' },
    { category: 'Observations', detail: data.consolidated?.ai_insights ?? 'N/A' }
  ]);

  const artifactsSheet = workbook.addWorksheet('Artifacts');
  artifactsSheet.columns = [
    { header: 'Type', key: 'type', width: 14 }, { header: 'Phase', key: 'phase', width: 16 },
    { header: 'Step', key: 'step', width: 40 }, { header: 'File Path', key: 'file', width: 60 }
  ];
  for (const a of data.artifacts) {
    artifactsSheet.addRow({ type: a.artifact_type, phase: a.capture_phase, step: a.step_description ?? '', file: a.file_path });
  }

  const rtmSheet = workbook.addWorksheet('Traceability (RTM)');
  rtmSheet.columns = [
    { header: 'Requirement Key', key: 'reqKey', width: 16 }, { header: 'Requirement Title', key: 'reqTitle', width: 40 },
    { header: 'Test Case', key: 'testCase', width: 40 }, { header: 'Execution Status', key: 'status', width: 16 }
  ];
  for (const row of data.rtm) {
    rtmSheet.addRow({ reqKey: row.req_key, reqTitle: row.requirement_title, testCase: row.test_case_title, status: row.status });
  }

  const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
  await recordExport(runId, 'xlsx');
  return { buffer, filename: `execution-report-${runId}.xlsx`, contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };
}

export async function generateRtmExport(project: any, rtm: RtmResult, format: 'pdf' | 'xlsx'): Promise<ExportResult> {
  if (format === 'xlsx') {
    const workbook = new ExcelJS.Workbook();
    const summarySheet = workbook.addWorksheet('RTM Summary');
    summarySheet.columns = [{ header: 'Metric', key: 'metric', width: 30 }, { header: 'Value', key: 'value', width: 20 }];
    summarySheet.addRows([
      { metric: 'Project', value: project.name },
      { metric: 'Total Requirements', value: rtm.total_requirements },
      { metric: 'Requirement Coverage %', value: rtm.requirement_coverage_pct },
      { metric: 'Test Coverage %', value: rtm.test_coverage_pct },
      { metric: 'Execution Coverage %', value: rtm.execution_coverage_pct },
      { metric: 'Covered', value: rtm.covered_requirements },
      { metric: 'Partially Covered', value: rtm.partially_covered_requirements },
      { metric: 'Uncovered', value: rtm.uncovered_requirements },
      { metric: 'Failed', value: rtm.failed_requirements }
    ]);

    const matrixSheet = workbook.addWorksheet('Requirement Matrix');
    matrixSheet.columns = [
      { header: 'Req Key', key: 'reqKey', width: 12 }, { header: 'Type', key: 'type', width: 16 },
      { header: 'Title', key: 'title', width: 50 }, { header: 'Module', key: 'module', width: 20 },
      { header: 'Linked Test Cases', key: 'linked', width: 18 }, { header: 'Executed', key: 'executed', width: 12 },
      { header: 'Passed', key: 'passed', width: 12 }, { header: 'Failed', key: 'failed', width: 12 },
      { header: 'Coverage Status', key: 'status', width: 18 }
    ];
    for (const row of rtm.requirements) {
      matrixSheet.addRow({
        reqKey: row.req_key, type: row.req_type, title: row.title, module: row.module ?? '',
        linked: row.linked_test_case_count, executed: row.executed_test_case_count,
        passed: row.passed_test_case_count, failed: row.failed_test_case_count, status: row.coverage_status
      });
    }

    const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
    return { buffer, filename: `rtm-${project.id}.xlsx`, contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };
  }

  const rowsHtml = rtm.requirements.map(r => `
    <tr>
      <td>${r.req_key}</td><td>${r.req_type}</td><td>${r.title}</td>
      <td>${r.linked_test_case_count}</td><td>${r.coverage_status}</td>
    </tr>
  `).join('');

  const html = `
<!DOCTYPE html><html><head><meta charset="UTF-8"><title>RTM - ${project.name}</title>
<style>
  body { font-family: Arial, sans-serif; padding: 32px; color: #111; }
  h1 { font-size: 20px; } table { width: 100%; border-collapse: collapse; margin-top: 16px; }
  th, td { border: 1px solid #ccc; padding: 6px 10px; font-size: 12px; text-align: left; }
  th { background: #f4f4f5; }
  .stats { display: flex; gap: 16px; margin-top: 12px; }
  .stat { border: 1px solid #ccc; border-radius: 6px; padding: 10px 16px; }
</style></head><body>
  <h1>Requirement Traceability Matrix — ${project.name}</h1>
  <div class="stats">
    <div class="stat">Requirement Coverage: <strong>${rtm.requirement_coverage_pct}%</strong></div>
    <div class="stat">Test Coverage: <strong>${rtm.test_coverage_pct}%</strong></div>
    <div class="stat">Execution Coverage: <strong>${rtm.execution_coverage_pct}%</strong></div>
  </div>
  <table>
    <thead><tr><th>Req Key</th><th>Type</th><th>Title</th><th>Linked Tests</th><th>Status</th></tr></thead>
    <tbody>${rowsHtml}</tbody>
  </table>
</body></html>`;

  const buffer = await htmlToPdfBuffer(html);
  return { buffer, filename: `rtm-${project.id}.pdf`, contentType: 'application/pdf' };
}

async function recordExport(runId: string, format: 'pdf' | 'xlsx') {
  await db.prepare(`
    INSERT INTO report_exports (id, run_id, format, file_path) VALUES (?, ?, ?, ?)
  `).run(nanoid(), runId, format, `generated-on-demand/${format}`);
}
