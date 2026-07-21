import { DatabaseSync, StatementSync } from 'node:sqlite';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

// Load dotenv relative to this file's position (server/db/postgres.ts -> ../../.env)
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const dbPath = path.resolve(__dirname, '../..', process.env.SQLITE_PATH ?? 'data/unisys.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const sqlite = new DatabaseSync(dbPath);
sqlite.exec('PRAGMA foreign_keys = ON;');

class SqliteBridge {
  private initPromise: Promise<void> | null = null;
  private statementCache = new Map<string, StatementSync>();

  setInitPromise(promise: Promise<void>) {
    this.initPromise = promise;
  }

  private async ready() {
    if (this.initPromise) {
      try {
        await this.initPromise;
      } catch (_) {
        // Ignore initialization errors here so we don't throw secondary errors;
        // let the actual query attempt run and fail naturally if tables are missing.
      }
    }
  }

  private statement(sql: string): StatementSync {
    let stmt = this.statementCache.get(sql);
    if (!stmt) {
      stmt = sqlite.prepare(sql);
      this.statementCache.set(sql, stmt);
    }
    return stmt;
  }

  prepare(sql: string) {
    const self = this;
    const flatten = (params: any[]) =>
      params.length === 1 && Array.isArray(params[0]) ? params[0] : params;

    return {
      get: async (...params: any[]) => {
        await self.ready();
        return self.statement(sql).get(...flatten(params));
      },
      all: async (...params: any[]) => {
        await self.ready();
        return self.statement(sql).all(...flatten(params));
      },
      run: async (...params: any[]) => {
        await self.ready();
        const info = self.statement(sql).run(...flatten(params));
        return {
          changes: Number(info.changes ?? 0),
          lastInsertRowid: info.lastInsertRowid ?? null
        };
      }
    };
  }

  async exec(sql: string) {
    await this.ready();
    sqlite.exec(sql);
  }

  transaction(callback: (...args: any[]) => any) {
    const self = this;
    return async (...args: any[]) => {
      await self.ready();
      sqlite.exec('BEGIN');
      try {
        const result = await callback(...args);
        sqlite.exec('COMMIT');
        return result;
      } catch (err) {
        try {
          sqlite.exec('ROLLBACK');
        } catch (_) {
          // ignore rollback failure, original error is what matters
        }
        throw err;
      }
    };
  }
}

const db = new SqliteBridge();

function tableColumns(table: string): string[] {
  return (sqlite.prepare(`PRAGMA table_info(${table})`).all() as any[]).map(r => r.name);
}

function tableExists(table: string): boolean {
  return !!sqlite
    .prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?`)
    .get(table);
}

function ensureColumn(table: string, column: string, definition: string) {
  if (!tableExists(table)) return;
  if (!tableColumns(table).includes(column)) {
    sqlite.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

// Initialize schema on boot
async function initSchema() {
  console.log('[SQLite] Initializing schema at', dbPath);
  try {
    sqlite.exec(`
      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        application_url TEXT NOT NULL,
        environment TEXT,
        browsers TEXT,
        viewport TEXT,
        tags TEXT,
        owner TEXT,
        team TEXT,
        repository TEXT,
        notes TEXT,
        discovery_model_json TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS project_auth_configs (
        id TEXT PRIMARY KEY,
        project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
        auth_type TEXT NOT NULL,
        config TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS project_requirements (
        id TEXT PRIMARY KEY,
        project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
        source_type TEXT,
        raw_content TEXT,
        file_path TEXT,
        parsed_content TEXT,
        status TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS requirement_analysis (
        id TEXT PRIMARY KEY,
        project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
        modules TEXT,
        features TEXT,
        actors TEXT,
        roles TEXT,
        permissions TEXT,
        business_rules TEXT,
        edge_cases TEXT,
        dependencies TEXT,
        integrations TEXT,
        validations TEXT,
        error_scenarios TEXT,
        generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS test_plans (
        id TEXT PRIMARY KEY,
        project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
        suite_type TEXT,
        generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS test_cases (
        id TEXT PRIMARY KEY,
        test_plan_id TEXT REFERENCES test_plans(id) ON DELETE CASCADE,
        title TEXT,
        description TEXT,
        status TEXT,
        priority TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS workflows (
        id TEXT PRIMARY KEY,
        test_case_id TEXT REFERENCES test_cases(id) ON DELETE CASCADE,
        blocks TEXT,
        compiled_spec_path TEXT,
        status TEXT,
        version INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS runs (
        id TEXT PRIMARY KEY,
        project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
        triggered_by TEXT,
        status TEXT,
        started_at TIMESTAMP,
        finished_at TIMESTAMP,
        completed_at TIMESTAMP,
        summary_json TEXT
      );

      CREATE TABLE IF NOT EXISTS run_test_cases (
        id TEXT PRIMARY KEY,
        run_id TEXT REFERENCES runs(id) ON DELETE CASCADE,
        test_case_id TEXT REFERENCES test_cases(id) ON DELETE CASCADE,
        workflow_id TEXT REFERENCES workflows(id),
        sequence_order INTEGER NOT NULL,
        status TEXT,
        started_at TIMESTAMP,
        finished_at TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS test_case_reports (
        id TEXT PRIMARY KEY,
        run_test_case_id TEXT REFERENCES run_test_cases(id) ON DELETE CASCADE,
        screenshots TEXT,
        video_path TEXT,
        logs_path TEXT,
        playwright_report_path TEXT,
        ai_summary TEXT,
        timeline TEXT,
        healed_selectors TEXT,
        network_logs_path TEXT
      );

      CREATE TABLE IF NOT EXISTS bug_reports (
        id TEXT PRIMARY KEY,
        run_id TEXT REFERENCES runs(id) ON DELETE CASCADE,
        test_name TEXT,
        root_cause TEXT,
        steps TEXT,
        fix TEXT,
        screenshot_path TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS consolidated_reports (
        id TEXT PRIMARY KEY,
        run_id TEXT REFERENCES runs(id) ON DELETE CASCADE,
        executive_summary TEXT,
        pass_count INTEGER DEFAULT 0,
        fail_count INTEGER DEFAULT 0,
        skipped_count INTEGER DEFAULT 0,
        coverage TEXT,
        ai_insights TEXT,
        root_cause_analysis TEXT,
        recommendations TEXT,
        generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS healed_selectors_history (
        id TEXT PRIMARY KEY,
        project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
        original_selector TEXT NOT NULL,
        healed_selector TEXT NOT NULL,
        page_url TEXT,
        step_description TEXT,
        action_type TEXT,
        confidence_score NUMERIC,
        explanation TEXT,
        success_count INTEGER DEFAULT 1,
        fail_count INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_healed_selectors_orig ON healed_selectors_history(original_selector);

      CREATE TABLE IF NOT EXISTS page_fingerprints (
        hash TEXT PRIMARY KEY,
        project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
        url_pattern TEXT,
        title TEXT,
        signature_json TEXT,
        seen_count INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS workflow_patterns (
        id TEXT PRIMARY KEY,
        project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
        workflow_intent TEXT NOT NULL,
        step_sequence TEXT,
        confidence_score NUMERIC DEFAULT 0.5,
        observed_count INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_workflow_patterns_intent ON workflow_patterns(project_id, workflow_intent);
    `);

    // Safety net for databases created by an older version of this schema
    // (mirrors the ALTER TABLE ADD COLUMN patches this file used to run against Postgres).
    ensureColumn('healed_selectors_history', 'fingerprint_hash', 'TEXT');
    ensureColumn('healed_selectors_history', 'intent_target_type', 'TEXT');
    ensureColumn('healed_selectors_history', 'workflow_intent', 'TEXT');
    ensureColumn('runs', 'completed_at', 'TIMESTAMP');
    ensureColumn('runs', 'summary_json', 'TEXT');
    ensureColumn('projects', 'description', 'TEXT');
    ensureColumn('projects', 'application_url', 'TEXT');
    ensureColumn('projects', 'environment', 'TEXT');
    ensureColumn('projects', 'browsers', 'TEXT');
    ensureColumn('projects', 'viewport', 'TEXT');
    ensureColumn('projects', 'tags', 'TEXT');
    ensureColumn('projects', 'owner', 'TEXT');
    ensureColumn('projects', 'team', 'TEXT');
    ensureColumn('projects', 'repository', 'TEXT');
    ensureColumn('projects', 'notes', 'TEXT');
    ensureColumn('projects', 'discovery_model_json', 'TEXT');
    ensureColumn('projects', 'updated_at', 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP');

    // Backfill application_url from the legacy `url` column where it exists, so pre-existing
    // rows keep working with code that now reads application_url.
    if (tableExists('projects') && tableColumns('projects').includes('url')) {
      sqlite.exec(`UPDATE projects SET application_url = url WHERE application_url IS NULL AND url IS NOT NULL`);
    }

    console.log('[SQLite] Database schema initialized successfully.');
  } catch (err) {
    console.error('[SQLite] Failed to initialize database schema:', err);
  }
}

// Fire-and-forget initialization
const initPromise = initSchema();
db.setInitPromise(initPromise);

export default db;
