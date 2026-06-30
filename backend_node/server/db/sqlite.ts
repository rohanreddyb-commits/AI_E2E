import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';

// Ensure env variables are loaded if running in isolation
dotenv.config();

const dbPath = process.env.DB_PATH ?? './data/runs.db';
const dbDir = path.dirname(dbPath);

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Initialize schema
db.exec(`
  CREATE TABLE IF NOT EXISTS runs (
    id TEXT PRIMARY KEY,
    url TEXT,
    scope TEXT,
    status TEXT,
    created_at TEXT,
    completed_at TEXT,
    summary_json TEXT
  );

  CREATE TABLE IF NOT EXISTS scenarios (
    id TEXT PRIMARY KEY,
    run_id TEXT,
    name TEXT,
    type TEXT,
    status TEXT,
    priority TEXT,
    FOREIGN KEY(run_id) REFERENCES runs(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS bug_reports (
    id TEXT PRIMARY KEY,
    run_id TEXT,
    test_name TEXT,
    root_cause TEXT,
    steps TEXT,
    fix TEXT,
    screenshot_path TEXT,
    FOREIGN KEY(run_id) REFERENCES runs(id) ON DELETE CASCADE
  );
`);

export default db;
