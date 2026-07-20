import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';

// Load dotenv relative to this file's position (server/db/postgres.ts -> ../../.env)
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const connectionString = process.env.DATABASE_URL;

const poolConfig: pg.PoolConfig = connectionString 
  ? { connectionString }
  : {
      host: process.env.PGHOST ?? 'localhost',
      port: Number(process.env.PGPORT ?? 5432),
      user: process.env.PGUSER ?? 'postgres',
      password: process.env.PGPASSWORD ?? 'postgres',
      database: process.env.PGDATABASE ?? 'unisys_db',
    };

const pool = new pg.Pool(poolConfig);

// Helper to convert SQLite "?" placeholders to PostgreSQL "$1", "$2", etc.
function convertSql(query: string): string {
  let index = 1;
  return query.replace(/\?/g, () => `$${index++}`);
}

class PostgresBridge {
  private initPromise: Promise<void> | null = null;

  setInitPromise(promise: Promise<void>) {
    this.initPromise = promise;
  }

  async query(sql: string, params: any[] = []) {
    if (this.initPromise) {
      try {
        await this.initPromise;
      } catch (_) {
        // Ignore initialization errors here so we don't throw secondary errors;
        // let the actual query attempt run and fail naturally if tables are missing.
      }
    }
    const converted = convertSql(sql);
    return await pool.query(converted, params);
  }

  prepare(sql: string) {
    const self = this;
    return {
      get: async (...params: any[]) => {
        // Flatten params in case they are passed as array instead of arguments
        const flatParams = params.length === 1 && Array.isArray(params[0]) ? params[0] : params;
        const res = await self.query(sql, flatParams);
        return res.rows[0];
      },
      all: async (...params: any[]) => {
        const flatParams = params.length === 1 && Array.isArray(params[0]) ? params[0] : params;
        const res = await self.query(sql, flatParams);
        return res.rows;
      },
      run: async (...params: any[]) => {
        const flatParams = params.length === 1 && Array.isArray(params[0]) ? params[0] : params;
        const res = await self.query(sql, flatParams);
        return {
          changes: res.rowCount ?? 0,
          lastInsertRowid: null
        };
      }
    };
  }

  async exec(sql: string) {
    await pool.query(sql);
  }

  transaction(callback: () => any) {
    return () => {
      return callback(); // fallback that doesn't actually wrap in a pg transaction since we don't have the client
    };
  }
}

const db = new PostgresBridge();

// Initialize schema on boot
async function initSchema() {
  console.log('[PostgreSQL] Initializing schema...');
  try {
    // Run migrations for existing database setups
    await db.exec(`
      ALTER TABLE runs ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP;
      ALTER TABLE runs ADD COLUMN IF NOT EXISTS summary_json TEXT;
    `).catch(() => {});

    // Older deployments created `projects` with only (id, name, url, created_at) before
    // description/application_url/etc. were added to the schema below. CREATE TABLE IF NOT
    // EXISTS is a no-op against an existing table, so patch it forward here instead.
    await db.exec(`
      ALTER TABLE projects ADD COLUMN IF NOT EXISTS description TEXT;
      ALTER TABLE projects ADD COLUMN IF NOT EXISTS application_url VARCHAR(500);
      ALTER TABLE projects ADD COLUMN IF NOT EXISTS environment VARCHAR(50);
      ALTER TABLE projects ADD COLUMN IF NOT EXISTS browsers JSONB;
      ALTER TABLE projects ADD COLUMN IF NOT EXISTS viewport JSONB;
      ALTER TABLE projects ADD COLUMN IF NOT EXISTS tags JSONB;
      ALTER TABLE projects ADD COLUMN IF NOT EXISTS owner VARCHAR(255);
      ALTER TABLE projects ADD COLUMN IF NOT EXISTS team VARCHAR(255);
      ALTER TABLE projects ADD COLUMN IF NOT EXISTS repository VARCHAR(500);
      ALTER TABLE projects ADD COLUMN IF NOT EXISTS notes TEXT;
      ALTER TABLE projects ADD COLUMN IF NOT EXISTS discovery_model_json TEXT;
      ALTER TABLE projects ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
    `).catch(() => {});

    // Backfill application_url from the legacy `url` column where it exists, so pre-existing
    // rows keep working with code that now reads application_url. Also drop the legacy
    // column's NOT NULL constraint, since current inserts only populate application_url.
    await db.exec(`
      DO $$
      BEGIN
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='projects' AND column_name='url') THEN
          UPDATE projects SET application_url = url WHERE application_url IS NULL AND url IS NOT NULL;
          ALTER TABLE projects ALTER COLUMN url DROP NOT NULL;
        END IF;
      END $$;
    `).catch(() => {});

    await db.exec(`
      -- Clean up old tables if we want a fresh start, or we can just leave this as IF NOT EXISTS
      -- But the spec says "Migrations run cleanly against an empty DB", so we use IF NOT EXISTS.
      
      CREATE TABLE IF NOT EXISTS projects (
        id VARCHAR(255) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        application_url VARCHAR(500) NOT NULL,
        environment VARCHAR(50),
        browsers JSONB,
        viewport JSONB,
        tags JSONB,
        owner VARCHAR(255),
        team VARCHAR(255),
        repository VARCHAR(500),
        notes TEXT,
        discovery_model_json TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS project_auth_configs (
        id VARCHAR(255) PRIMARY KEY,
        project_id VARCHAR(255) REFERENCES projects(id) ON DELETE CASCADE,
        auth_type VARCHAR(100) NOT NULL,
        config JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS project_requirements (
        id VARCHAR(255) PRIMARY KEY,
        project_id VARCHAR(255) REFERENCES projects(id) ON DELETE CASCADE,
        source_type VARCHAR(100),
        raw_content TEXT,
        file_path TEXT,
        parsed_content JSONB,
        status VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS requirement_analysis (
        id VARCHAR(255) PRIMARY KEY,
        project_id VARCHAR(255) REFERENCES projects(id) ON DELETE CASCADE,
        modules JSONB,
        features JSONB,
        actors JSONB,
        roles JSONB,
        permissions JSONB,
        business_rules JSONB,
        edge_cases JSONB,
        dependencies JSONB,
        integrations JSONB,
        validations JSONB,
        error_scenarios JSONB,
        generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS test_plans (
        id VARCHAR(255) PRIMARY KEY,
        project_id VARCHAR(255) REFERENCES projects(id) ON DELETE CASCADE,
        suite_type VARCHAR(100),
        generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS test_cases (
        id VARCHAR(255) PRIMARY KEY,
        test_plan_id VARCHAR(255) REFERENCES test_plans(id) ON DELETE CASCADE,
        title VARCHAR(255),
        description TEXT,
        status VARCHAR(100),
        priority VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS workflows (
        id VARCHAR(255) PRIMARY KEY,
        test_case_id VARCHAR(255) REFERENCES test_cases(id) ON DELETE CASCADE,
        blocks JSONB,
        compiled_spec_path TEXT,
        status VARCHAR(100),
        version INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS runs (
        id VARCHAR(255) PRIMARY KEY,
        project_id VARCHAR(255) REFERENCES projects(id) ON DELETE CASCADE,
        triggered_by VARCHAR(255),
        status VARCHAR(100),
        started_at TIMESTAMP,
        finished_at TIMESTAMP,
        completed_at TIMESTAMP,
        summary_json TEXT
      );

      CREATE TABLE IF NOT EXISTS run_test_cases (
        id VARCHAR(255) PRIMARY KEY,
        run_id VARCHAR(255) REFERENCES runs(id) ON DELETE CASCADE,
        test_case_id VARCHAR(255) REFERENCES test_cases(id) ON DELETE CASCADE,
        workflow_id VARCHAR(255) REFERENCES workflows(id),
        sequence_order INTEGER NOT NULL,
        status VARCHAR(100),
        started_at TIMESTAMP,
        finished_at TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS test_case_reports (
        id VARCHAR(255) PRIMARY KEY,
        run_test_case_id VARCHAR(255) REFERENCES run_test_cases(id) ON DELETE CASCADE,
        screenshots JSONB,
        video_path TEXT,
        logs_path TEXT,
        playwright_report_path TEXT,
        ai_summary TEXT,
        timeline JSONB,
        healed_selectors JSONB,
        network_logs_path TEXT
      );

      CREATE TABLE IF NOT EXISTS consolidated_reports (
        id VARCHAR(255) PRIMARY KEY,
        run_id VARCHAR(255) REFERENCES runs(id) ON DELETE CASCADE,
        executive_summary TEXT,
        pass_count INTEGER DEFAULT 0,
        fail_count INTEGER DEFAULT 0,
        skipped_count INTEGER DEFAULT 0,
        coverage JSONB,
        ai_insights TEXT,
        root_cause_analysis TEXT,
        recommendations TEXT,
        generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS healed_selectors_history (
        id VARCHAR(255) PRIMARY KEY,
        project_id VARCHAR(255) REFERENCES projects(id) ON DELETE CASCADE,
        original_selector TEXT NOT NULL,
        healed_selector TEXT NOT NULL,
        page_url TEXT,
        step_description TEXT,
        action_type VARCHAR(50),
        confidence_score NUMERIC,
        explanation TEXT,
        success_count INTEGER DEFAULT 1,
        fail_count INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_healed_selectors_orig ON healed_selectors_history(original_selector);
    `);
    console.log('[PostgreSQL] Database schema initialized successfully.');
  } catch (err) {
    console.error('[PostgreSQL] Failed to initialize database schema:', err);
  }
}

// Fire-and-forget initialization
const initPromise = initSchema();
db.setInitPromise(initPromise);

export default db;
