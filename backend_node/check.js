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
    const res = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'projects';
    `);
    console.log(res.rows);
  } catch(e) {
    console.error('Error:', e);
  } finally {
    pool.end();
  }
}

run();
