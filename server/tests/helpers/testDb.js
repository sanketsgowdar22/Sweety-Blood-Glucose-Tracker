import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pool from '../../src/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Ensures schema.sql is applied on the test database before test suites run.
 */
export async function ensureTestSchema() {
  const schemaPath = path.resolve(__dirname, '../../db/schema.sql');
  const sql = await fs.readFile(schemaPath, 'utf8');
  await pool.query(sql);
}

/**
 * Clears all application data and resets serial IDs between tests.
 */
export async function truncateAll() {
  await pool.query('TRUNCATE TABLE readings, users RESTART IDENTITY CASCADE');
}

export async function closeTestDb() {
  await pool.end();
}
