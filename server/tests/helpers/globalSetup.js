import pg from 'pg';
import config from '../../src/config.js';
import { runMigrations } from '../../db/migrate.js';

/**
 * Ensures the test database has all SQL migrations applied before Vitest runs suites.
 */
export async function setup() {
  const connectionString = config.testDatabaseUrl || config.databaseUrl;
  const setupPool = new pg.Pool({ connectionString });
  try {
    await runMigrations(setupPool);
  } finally {
    await setupPool.end();
  }
}
