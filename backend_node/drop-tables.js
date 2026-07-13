const pg = require('pg');
const pool = new pg.Pool({
  host: 'localhost',
  port: 5432,
  user: 'postgres',
  password: 'kali',
  database: 'unisys_db'
});

async function run() {
  try {
    await pool.query(`
      DROP TABLE IF EXISTS consolidated_reports CASCADE;
      DROP TABLE IF EXISTS test_case_reports CASCADE;
      DROP TABLE IF EXISTS run_test_cases CASCADE;
      DROP TABLE IF EXISTS runs CASCADE;
      DROP TABLE IF EXISTS workflows CASCADE;
      DROP TABLE IF EXISTS test_cases CASCADE;
      DROP TABLE IF EXISTS test_plans CASCADE;
      DROP TABLE IF EXISTS requirement_analysis CASCADE;
      DROP TABLE IF EXISTS project_requirements CASCADE;
      DROP TABLE IF EXISTS project_auth_configs CASCADE;
      DROP TABLE IF EXISTS projects CASCADE;
    `);
    console.log('Dropped all tables');
  } catch(e) {
    console.error('Error:', e);
  } finally {
    pool.end();
  }
}

run();
