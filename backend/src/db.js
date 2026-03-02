const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

const DB_PATH = path.resolve(__dirname, '..', 'data.db');
const SCHEMA_PATH = path.resolve(__dirname, '..', 'sql', 'schema.sql');

let dbInstance;

async function getDb() {
  if (dbInstance) return dbInstance;

  dbInstance = await open({
    filename: DB_PATH,
    driver: sqlite3.Database,
  });

  const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
  await dbInstance.exec(schemaSql);
  return dbInstance;
}

module.exports = { getDb };
