import db from '../db/sqlite.js';

export type RequirementCoverageStatus = 'covered' | 'partially_covered' | 'uncovered' | 'failed';

export interface RequirementRtmRow {
  id: string;
  req_key: string;
  req_type: string;
  title: string;
  module: string | null;
  priority: string | null;
  linked_test_case_count: number;
  executed_test_case_count: number;
  passed_test_case_count: number;
  failed_test_case_count: number;
  coverage_status: RequirementCoverageStatus;
}

export interface RtmResult {
  project_id: string;
  total_requirements: number;
  covered_requirements: number;
  partially_covered_requirements: number;
  uncovered_requirements: number;
  failed_requirements: number;
  total_test_cases: number;
  traceable_test_cases: number;
  requirement_coverage_pct: number;
  test_coverage_pct: number;
  execution_coverage_pct: number;
  requirements: RequirementRtmRow[];
}

function pct(numerator: number, denominator: number): number {
  if (denominator === 0) return 0;
  return Math.round((numerator / denominator) * 10000) / 100;
}

/**
 * Computes the live Requirement Traceability Matrix for a project by walking
 * requirements_catalog -> test_case_requirements -> test_cases -> the most
 * recent run's run_test_cases execution status. Always computed fresh from
 * canonical tables (never cached) so it reflects the current state of the
 * requirement/test-case/workflow/spec chain exactly.
 */
export async function computeRTM(projectId: string): Promise<RtmResult> {
  const requirements = await db.prepare(`
    SELECT id, req_key, req_type, title, module, priority
    FROM requirements_catalog
    WHERE project_id = ? AND status = 'active'
    ORDER BY req_key ASC
  `).all(projectId) as any[];

  const totalTestCases = await db.prepare(`
    SELECT COUNT(*) as cnt FROM test_cases tc
    JOIN test_plans tp ON tp.id = tc.test_plan_id
    WHERE tp.project_id = ?
  `).get(projectId) as any;

  const traceableTestCases = await db.prepare(`
    SELECT COUNT(DISTINCT tcr.test_case_id) as cnt
    FROM test_case_requirements tcr
    JOIN test_cases tc ON tc.id = tcr.test_case_id
    JOIN test_plans tp ON tp.id = tc.test_plan_id
    WHERE tp.project_id = ?
  `).get(projectId) as any;

  // Latest execution status per test case, across that test case's most recent run.
  const executionRows = await db.prepare(`
    SELECT rtc.test_case_id, rtc.status
    FROM run_test_cases rtc
    JOIN runs r ON r.id = rtc.run_id
    WHERE r.project_id = ?
      AND rtc.finished_at = (
        SELECT MAX(rtc2.finished_at) FROM run_test_cases rtc2 WHERE rtc2.test_case_id = rtc.test_case_id
      )
  `).all(projectId) as any[];
  const latestStatusByTestCase = new Map(executionRows.map(r => [r.test_case_id, r.status]));

  const requirementRows: RequirementRtmRow[] = [];
  let covered = 0, partiallyCovered = 0, uncovered = 0, failed = 0;
  let executionCoveredCount = 0;

  for (const requirement of requirements) {
    const links = await db.prepare(`
      SELECT test_case_id FROM test_case_requirements WHERE requirement_id = ?
    `).all(requirement.id) as any[];

    const linkedCount = links.length;
    let executedCount = 0, passedCount = 0, failedCount = 0;
    for (const link of links) {
      const status = latestStatusByTestCase.get(link.test_case_id);
      if (status) executedCount += 1;
      if (status === 'passed' || status === 'completed') passedCount += 1;
      if (status === 'failed') failedCount += 1;
    }

    let status: RequirementCoverageStatus;
    if (linkedCount === 0) {
      status = 'uncovered';
      uncovered += 1;
    } else if (failedCount > 0) {
      status = 'failed';
      failed += 1;
    } else if (executedCount === linkedCount && passedCount === linkedCount) {
      status = 'covered';
      covered += 1;
      executionCoveredCount += 1;
    } else {
      status = 'partially_covered';
      partiallyCovered += 1;
    }

    requirementRows.push({
      id: requirement.id,
      req_key: requirement.req_key,
      req_type: requirement.req_type,
      title: requirement.title,
      module: requirement.module,
      priority: requirement.priority,
      linked_test_case_count: linkedCount,
      executed_test_case_count: executedCount,
      passed_test_case_count: passedCount,
      failed_test_case_count: failedCount,
      coverage_status: status
    });
  }

  const totalRequirements = requirements.length;
  return {
    project_id: projectId,
    total_requirements: totalRequirements,
    covered_requirements: covered,
    partially_covered_requirements: partiallyCovered,
    uncovered_requirements: uncovered,
    failed_requirements: failed,
    total_test_cases: Number(totalTestCases?.cnt ?? 0),
    traceable_test_cases: Number(traceableTestCases?.cnt ?? 0),
    requirement_coverage_pct: pct(totalRequirements - uncovered, totalRequirements),
    test_coverage_pct: pct(Number(traceableTestCases?.cnt ?? 0), Number(totalTestCases?.cnt ?? 0)),
    execution_coverage_pct: pct(executionCoveredCount, totalRequirements),
    requirements: requirementRows
  };
}
