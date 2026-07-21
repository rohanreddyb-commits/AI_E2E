const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const dbPath = process.env.SQLITE_PATH
  ? path.resolve(__dirname, process.env.SQLITE_PATH)
  : path.resolve(__dirname, 'data/unisys.db');

const db = new DatabaseSync(dbPath);

try {
  const rows = db.prepare('PRAGMA table_info(projects)').all();
  console.log(rows.map(r => ({ column_name: r.name, data_type: r.type })));
} catch (e) {
  console.error('Error:', e);
} finally {
  db.close();
}
