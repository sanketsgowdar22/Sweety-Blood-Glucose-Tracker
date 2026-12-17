import pg from 'pg';
import config from './config.js';

// Keep PostgreSQL DATE (OID 1082) values as plain 'YYYY-MM-DD' strings
// so local timezone offsets never shift a reading to the previous/next day.
pg.types.setTypeParser(1082, (value) => value);

const isTestEnv = config.nodeEnv === 'test' || Boolean(process.env.JEST_WORKER_ID);

const connectionString = isTestEnv
  ? config.testDatabaseUrl || config.databaseUrl
  : config.databaseUrl;

const pool = new pg.Pool({ connectionString });

export default pool;
