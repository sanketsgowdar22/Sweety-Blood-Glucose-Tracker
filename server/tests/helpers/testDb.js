import pool from '../../src/db.js';
import { runMigrations } from '../../db/migrate.js';

/**
 * Ensures migrations are applied on the test database before suites run.
 */
export async function ensureTestSchema() {
  await runMigrations(pool);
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
