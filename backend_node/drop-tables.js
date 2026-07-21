const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const dbPath = process.env.SQLITE_PATH
  ? path.resolve(__dirname, process.env.SQLITE_PATH)
  : path.resolve(__dirname, 'data/unisys.db');

const db = new DatabaseSync(dbPath);

try {
  db.exec('PRAGMA foreign_keys = ON');
  // Order respects FK dependencies (children before parents) since SQLite has no CASCADE keyword on DROP.
  db.exec(`
    DROP TABLE IF EXISTS consolidated_reports;
    DROP TABLE IF EXISTS test_case_reports;
    DROP TABLE IF EXISTS run_test_cases;
    DROP TABLE IF EXISTS runs;
    DROP TABLE IF EXISTS workflows;
    DROP TABLE IF EXISTS test_cases;
    DROP TABLE IF EXISTS test_plans;
    DROP TABLE IF EXISTS requirement_analysis;
    DROP TABLE IF EXISTS project_requirements;
    DROP TABLE IF EXISTS project_auth_configs;
    DROP TABLE IF EXISTS healed_selectors_history;
    DROP TABLE IF EXISTS projects;
  `);
  console.log('Dropped all tables');
} catch (e) {
  console.error('Error:', e);
} finally {
  db.close();
}
