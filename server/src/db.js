import pg from 'pg';
import config from './config.js';

// Keep PostgreSQL DATE (OID 1082) values as plain 'YYYY-MM-DD' strings
// so local timezone offsets never shift a reading to the previous/next day.
pg.types.setTypeParser(1082, (value) => value);

const connectionString =
  config.nodeEnv === 'test'
    ? config.testDatabaseUrl || config.databaseUrl
    : config.databaseUrl;

const pool = new pg.Pool({ connectionString });

export default pool;
