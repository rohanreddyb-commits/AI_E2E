import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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
}

const db = new PostgresBridge();

// Initialize schema on boot
async function initSchema() {
  console.log('[PostgreSQL] Initializing schema...');
  try {
    await db.exec(`
      CREATE TABLE IF NOT EXISTS runs (
        id VARCHAR(255) PRIMARY KEY,
        url VARCHAR(500),
        scope VARCHAR(255),
        status VARCHAR(255),
        created_at VARCHAR(255),
        completed_at VARCHAR(255),
        summary_json TEXT,
        project_id VARCHAR(255),
        discovery_model_json TEXT
      );

      CREATE TABLE IF NOT EXISTS scenarios (
        id VARCHAR(255) PRIMARY KEY,
        run_id VARCHAR(255),
        name VARCHAR(255),
        type VARCHAR(255),
        status VARCHAR(255),
        priority VARCHAR(255),
        FOREIGN KEY(run_id) REFERENCES runs(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS bug_reports (
        id VARCHAR(255) PRIMARY KEY,
        run_id VARCHAR(255),
        test_name TEXT,
        root_cause TEXT,
        steps TEXT,
        fix TEXT,
        screenshot_path TEXT,
        execution_id VARCHAR(255),
        flow_id VARCHAR(255),
        failed_step_index INTEGER,
        FOREIGN KEY(run_id) REFERENCES runs(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS projects (
        id VARCHAR(255) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        url VARCHAR(500) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS test_plans (
        id VARCHAR(255) PRIMARY KEY,
        run_id VARCHAR(255) NOT NULL,
        feature_name VARCHAR(255) NOT NULL,
        business_goal TEXT,
        test_objective TEXT,
        preconditions TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(run_id) REFERENCES runs(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS test_flows (
        id VARCHAR(255) PRIMARY KEY,
        run_id VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        status VARCHAR(255) DEFAULT 'draft',
        playwright_code TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(run_id) REFERENCES runs(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS flow_steps (
        id VARCHAR(255) PRIMARY KEY,
        flow_id VARCHAR(255) NOT NULL,
        block_type VARCHAR(255),
        description TEXT NOT NULL,
        target_selector TEXT,
        value TEXT,
        assertion TEXT,
        order_index INTEGER NOT NULL,
        metadata_json TEXT,
        FOREIGN KEY(flow_id) REFERENCES test_flows(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS executions (
        id VARCHAR(255) PRIMARY KEY,
        run_id VARCHAR(255) NOT NULL,
        flow_id VARCHAR(255) NOT NULL,
        status VARCHAR(255) DEFAULT 'pending',
        started_at VARCHAR(255),
        finished_at VARCHAR(255),
        duration_ms INTEGER,
        log_output_path TEXT,
        video_artifact_path TEXT,
        trace_artifact_path TEXT,
        FOREIGN KEY(run_id) REFERENCES runs(id) ON DELETE CASCADE,
        FOREIGN KEY(flow_id) REFERENCES test_flows(id) ON DELETE CASCADE
      );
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
