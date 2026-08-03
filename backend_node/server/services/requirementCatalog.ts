import { nanoid } from 'nanoid';
import db from '../db/sqlite.js';

interface CatalogGroup {
  req_type: string;
  items: any[] | undefined;
  titleKey: string;
  descKey?: string;
  moduleKey?: string;
}

/**
 * Flattens an AI requirement_analysis result into discrete, addressable
 * requirements_catalog rows (the RTM's source-of-truth unit). Each row gets a
 * stable, human-readable req_key (e.g. REQ-014) scoped to the project, so
 * generated test cases can cite exactly which requirement they cover.
 */
export async function buildRequirementsCatalog(
  projectId: string,
  analysisId: string,
  analysis: any
): Promise<{ created: number }> {
  const groups: CatalogGroup[] = [
    { req_type: 'module', items: analysis.modules, titleKey: 'name', descKey: 'description' },
    { req_type: 'feature', items: analysis.features, titleKey: 'name', descKey: 'description', moduleKey: 'module' },
    { req_type: 'actor', items: analysis.actors, titleKey: 'name', descKey: 'description' },
    { req_type: 'business_rule', items: analysis.business_rules, titleKey: 'rule', descKey: 'context' },
    { req_type: 'edge_case', items: analysis.edge_cases, titleKey: 'scenario', descKey: 'impact' },
    { req_type: 'validation_rule', items: analysis.validations, titleKey: 'field', descKey: 'rule' },
    { req_type: 'error_scenario', items: analysis.error_scenarios, titleKey: 'trigger', descKey: 'expected_behavior' }
  ];

  const row = await db.prepare(
    `SELECT COUNT(*) as cnt FROM requirements_catalog WHERE project_id = ?`
  ).get(projectId) as any;
  let seq = Number(row?.cnt ?? 0);

  const insert = db.prepare(`
    INSERT INTO requirements_catalog
      (id, project_id, requirement_analysis_id, req_key, req_type, title, description, module, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active')
  `);

  let created = 0;
  for (const group of groups) {
    for (const item of group.items || []) {
      seq += 1;
      const reqKey = `REQ-${String(seq).padStart(4, '0')}`;
      const title = typeof item === 'string' ? item : (item?.[group.titleKey] ?? `Untitled ${group.req_type}`);
      const description = typeof item === 'string' ? null : (group.descKey ? item?.[group.descKey] ?? null : null);
      const moduleName = group.moduleKey ? (typeof item === 'string' ? null : item?.[group.moduleKey] ?? null) : null;

      await insert.run(nanoid(), projectId, analysisId, reqKey, group.req_type, String(title), description, moduleName);
      created += 1;
    }
  }

  return { created };
}

/**
 * Returns the active requirements_catalog rows for a project, keyed by req_key,
 * so callers can resolve LLM-cited req_keys back to real database ids without
 * trusting the LLM's own id claims.
 */
export async function getActiveRequirementsByKey(projectId: string): Promise<Map<string, any>> {
  const rows = await db.prepare(
    `SELECT * FROM requirements_catalog WHERE project_id = ? AND status = 'active'`
  ).all(projectId) as any[];
  return new Map(rows.map(r => [r.req_key, r]));
}

export async function listRequirementsCatalog(projectId: string): Promise<any[]> {
  return await db.prepare(
    `SELECT * FROM requirements_catalog WHERE project_id = ? ORDER BY req_key ASC`
  ).all(projectId) as any[];
}
