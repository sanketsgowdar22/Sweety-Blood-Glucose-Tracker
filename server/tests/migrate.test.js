import pool from '../src/db.js';
import { runMigrations } from '../db/migrate.js';
import { closeTestDb } from './helpers/testDb.js';

describe('Database migrations', () => {
  afterAll(async () => {
    await closeTestDb();
  });

  test('runs twice on an empty database without errors and records one row per file', async () => {
    await pool.query('DROP TABLE IF EXISTS readings, users, schema_migrations CASCADE');

    await runMigrations(pool);
    await runMigrations(pool);

    const { rows } = await pool.query('SELECT name FROM schema_migrations ORDER BY name');
    expect(rows).toEqual([{ name: '001_initial.sql' }]);

    const tables = await pool.query(`
      SELECT tablename
      FROM pg_tables
      WHERE schemaname = 'public' AND tablename IN ('users', 'readings')
      ORDER BY tablename
    `);
    expect(tables.rows.map((r) => r.tablename)).toEqual(['readings', 'users']);
  });

  test('runs cleanly on a database that already has tables without schema_migrations', async () => {
    await pool.query('DROP TABLE IF EXISTS schema_migrations');

    await runMigrations(pool);

    const { rows } = await pool.query('SELECT name FROM schema_migrations ORDER BY name');
    expect(rows).toEqual([{ name: '001_initial.sql' }]);
  });
});
