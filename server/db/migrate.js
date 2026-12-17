import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pool from '../src/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Applies server/db/schema.sql idempotently against the configured PostgreSQL database.
 */
async function migrate() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = await fs.readFile(schemaPath, 'utf8');
  await pool.query(sql);
}

try {
  await migrate();
  console.log('Database migration completed successfully.');
} catch (err) {
  console.error('Database migration failed:', err.message);
  process.exitCode = 1;
} finally {
  // Close the pool so the CLI script exits immediately after migrating.
  await pool.end();
}
