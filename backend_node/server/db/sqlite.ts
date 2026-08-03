import { DatabaseSync, StatementSync } from 'node:sqlite';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

// Load dotenv relative to this file's position (server/db/sqlite.ts -> ../../.env)
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const dbPath = path.resolve(__dirname, '../..', process.env.SQLITE_PATH ?? 'data/unisys.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const sqlite = new DatabaseSync(dbPath);
sqlite.exec('PRAGMA foreign_keys = ON;');
sqlite.exec('PRAGMA journal_mode = WAL;');
sqlite.exec('PRAGMA synchronous = FULL;');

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

      -- ==========================================================================
      -- Pentest Module (see files/4_Pentest_Backend_Schema.md) — pentest_* tables
      -- ==========================================================================

      CREATE TABLE IF NOT EXISTS pentest_runs (
        run_id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        goal TEXT NOT NULL,
        allowed_targets TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('running','completed','paused','failed')),
        revision INTEGER NOT NULL DEFAULT 0,
        max_attempts_per_task INTEGER NOT NULL DEFAULT 2,
        backend TEXT NOT NULL CHECK (backend IN ('docker','ssh','local')),
        provider TEXT NOT NULL CHECK (provider IN ('ollama','claude','codex')),
        model TEXT,
        max_decisions INTEGER NOT NULL DEFAULT 20,
        created_at REAL NOT NULL
      );

      CREATE TABLE IF NOT EXISTS pentest_tasks (
        run_id TEXT NOT NULL REFERENCES pentest_runs(run_id) ON DELETE CASCADE,
        task_id TEXT NOT NULL,
        kind TEXT NOT NULL CHECK (kind IN ('discover','enumerate','test','exploit','verify','recover')),
        target TEXT NOT NULL,
        objective TEXT NOT NULL,
        done_when TEXT NOT NULL,
        basis_ids TEXT NOT NULL,
        depends_on TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('blocked','ready','active','done','failed')),
        created_revision INTEGER NOT NULL,
        PRIMARY KEY (run_id, task_id)
      );

      CREATE TABLE IF NOT EXISTS pentest_attempts (
        attempt_id TEXT PRIMARY KEY,
        run_id TEXT NOT NULL REFERENCES pentest_runs(run_id) ON DELETE CASCADE,
        task_id TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('active','done','progress','blocked','failed','error')),
        started_revision INTEGER NOT NULL,
        finished_revision INTEGER,
        trace_episode_id TEXT,
        summary TEXT,
        failure_kind TEXT,
        failure_message TEXT,
        FOREIGN KEY (run_id, task_id) REFERENCES pentest_tasks(run_id, task_id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS pentest_observations (
        observation_id TEXT PRIMARY KEY,
        run_id TEXT NOT NULL REFERENCES pentest_runs(run_id) ON DELETE CASCADE,
        task_id TEXT NOT NULL,
        attempt_id TEXT NOT NULL REFERENCES pentest_attempts(attempt_id) ON DELETE CASCADE,
        statement TEXT NOT NULL,
        trace_episode_id TEXT NOT NULL,
        evidence_sequences TEXT NOT NULL,
        created_revision INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS pentest_transitions (
        run_id TEXT NOT NULL REFERENCES pentest_runs(run_id) ON DELETE CASCADE,
        revision INTEGER NOT NULL,
        kind TEXT NOT NULL CHECK (kind IN ('run_created','plan_committed','attempt_committed','attempt_failed','supervisor_failed','decision_limit_reached')),
        task_id TEXT,
        attempt_id TEXT,
        detail TEXT NOT NULL,
        created_at REAL NOT NULL,
        PRIMARY KEY (run_id, revision)
      );

      CREATE TABLE IF NOT EXISTS pentest_findings (
        finding_id TEXT PRIMARY KEY,
        run_id TEXT NOT NULL REFERENCES pentest_runs(run_id) ON DELETE CASCADE,
        severity TEXT NOT NULL CHECK (severity IN ('info','low','medium','high','critical')),
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        evidence_observation_ids TEXT NOT NULL,
        recommendation TEXT,
        created_at REAL NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_pentest_tasks_run_status ON pentest_tasks(run_id, status);
      CREATE INDEX IF NOT EXISTS idx_pentest_observations_run_task ON pentest_observations(run_id, task_id);
      CREATE INDEX IF NOT EXISTS idx_pentest_attempts_run_task ON pentest_attempts(run_id, task_id);
      CREATE INDEX IF NOT EXISTS idx_pentest_findings_run ON pentest_findings(run_id);

      -- ==========================================================================
      -- Enterprise extensions: document ingestion, RTM, artifacts, report export,
      -- generated-code governance (see README Part 6 / architecture notes)
      -- ==========================================================================

      -- Discrete, addressable requirement units extracted from a requirement_analysis
      -- run. This is the "source of truth" unit that generated test cases link back to.
      CREATE TABLE IF NOT EXISTS requirements_catalog (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        requirement_analysis_id TEXT REFERENCES requirement_analysis(id) ON DELETE CASCADE,
        req_key TEXT NOT NULL,
        req_type TEXT NOT NULL CHECK (req_type IN (
          'module','feature','actor','functional','non_functional','business_rule',
          'validation_rule','acceptance_criteria','edge_case','test_scenario','error_scenario'
        )),
        title TEXT NOT NULL,
        description TEXT,
        module TEXT,
        priority TEXT,
        version INTEGER NOT NULL DEFAULT 1,
        status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','superseded','removed')),
        superseded_by TEXT REFERENCES requirements_catalog(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE UNIQUE INDEX IF NOT EXISTS idx_requirements_catalog_key ON requirements_catalog(project_id, req_key, version);
      CREATE INDEX IF NOT EXISTS idx_requirements_catalog_project_status ON requirements_catalog(project_id, status);

      -- Traceability join: which requirement(s) a generated test case covers.
      CREATE TABLE IF NOT EXISTS test_case_requirements (
        id TEXT PRIMARY KEY,
        test_case_id TEXT NOT NULL REFERENCES test_cases(id) ON DELETE CASCADE,
        requirement_id TEXT NOT NULL REFERENCES requirements_catalog(id) ON DELETE CASCADE,
        coverage_type TEXT NOT NULL DEFAULT 'primary' CHECK (coverage_type IN ('primary','partial')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE UNIQUE INDEX IF NOT EXISTS idx_test_case_requirements_pair ON test_case_requirements(test_case_id, requirement_id);
      CREATE INDEX IF NOT EXISTS idx_test_case_requirements_req ON test_case_requirements(requirement_id);

      -- RTM coverage snapshots (history), so RTM state can be compared over time.
      CREATE TABLE IF NOT EXISTS rtm_snapshots (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        requirement_coverage_pct NUMERIC NOT NULL,
        test_coverage_pct NUMERIC NOT NULL,
        execution_coverage_pct NUMERIC NOT NULL,
        total_requirements INTEGER NOT NULL,
        covered_requirements INTEGER NOT NULL,
        partially_covered_requirements INTEGER NOT NULL,
        uncovered_requirements INTEGER NOT NULL,
        failed_requirements INTEGER NOT NULL,
        details_json TEXT,
        generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_rtm_snapshots_project ON rtm_snapshots(project_id, generated_at);

      -- Fine-grained artifact registry: one row per screenshot/video/trace captured
      -- during execution, addressable independently of the whole-report/whole-video
      -- downloads that already exist.
      CREATE TABLE IF NOT EXISTS artifacts (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        run_id TEXT REFERENCES runs(id) ON DELETE CASCADE,
        run_test_case_id TEXT REFERENCES run_test_cases(id) ON DELETE CASCADE,
        test_case_id TEXT REFERENCES test_cases(id) ON DELETE CASCADE,
        artifact_type TEXT NOT NULL CHECK (artifact_type IN ('screenshot','video','trace')),
        capture_phase TEXT NOT NULL CHECK (capture_phase IN (
          'step','assertion','failure','heal_event','final_state'
        )),
        step_index INTEGER,
        step_description TEXT,
        file_path TEXT NOT NULL,
        file_size INTEGER,
        mime_type TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_artifacts_run ON artifacts(run_id);
      CREATE INDEX IF NOT EXISTS idx_artifacts_run_test_case ON artifacts(run_test_case_id);

      -- Audit trail of every generated PDF/Excel report export.
      CREATE TABLE IF NOT EXISTS report_exports (
        id TEXT PRIMARY KEY,
        run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
        format TEXT NOT NULL CHECK (format IN ('pdf','xlsx')),
        file_path TEXT NOT NULL,
        generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_report_exports_run ON report_exports(run_id);

      -- Audit trail of every uploaded requirement document (PDF/DOCX/text) and its
      -- extraction outcome, independent of the parsed content stored inline.
      CREATE TABLE IF NOT EXISTS document_uploads (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        requirement_id TEXT REFERENCES project_requirements(id) ON DELETE CASCADE,
        original_filename TEXT NOT NULL,
        stored_path TEXT NOT NULL,
        mime_type TEXT,
        file_size INTEGER,
        extraction_status TEXT NOT NULL CHECK (extraction_status IN ('pending','success','failed')),
        extraction_error TEXT,
        extracted_chars INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_document_uploads_project ON document_uploads(project_id);
    `);

    // Safety net for database schema columns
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

    // Generated-code governance: track what a compiled spec was generated from and
    // whether its source (workflow blocks / linked requirements) has since changed.
    ensureColumn('workflows', 'source_hash', 'TEXT');
    ensureColumn('workflows', 'regeneration_needed', 'INTEGER DEFAULT 0');
    ensureColumn('workflows', 'compiled_at', 'TIMESTAMP');

    // Requirement upload/versioning support (Feature 1 + governance).
    ensureColumn('project_requirements', 'original_filename', 'TEXT');
    ensureColumn('project_requirements', 'mime_type', 'TEXT');
    ensureColumn('project_requirements', 'version', 'INTEGER DEFAULT 1');
    ensureColumn('project_requirements', 'superseded_by', 'TEXT');

    // Test case priority linkage back to requirements_catalog is via the
    // test_case_requirements join table (many-to-many), not a column here.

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
