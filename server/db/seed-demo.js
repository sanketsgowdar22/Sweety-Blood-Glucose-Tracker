import bcrypt from 'bcrypt';
import config from '../src/config.js';
import { SLOT_VALUES } from '../src/constants.js';
import pool from '../src/db.js';
import { getTodayInTimezone } from '../src/utils/dates.js';

const DEMO_NAME = 'Demo User';
const DEMO_EMAIL = 'demo@sweety.test';
const DEMO_PASS = 'Demo@1234';

// Deterministic PRNG (Mulberry32) so demo data is reproducible across runs.
function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function subtractDays(dateStr, daysAgo) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d - daysAgo));
  return dt.toISOString().slice(0, 10);
}

async function seedDemo() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run seed:demo in production.');
  }

  const existing = await pool.query('SELECT id FROM users WHERE lower(email) = $1', [DEMO_EMAIL]);
  let userId;

  if (existing.rows.length > 0) {
    userId = existing.rows[0].id;
  } else {
    const hash = await bcrypt.hash(DEMO_PASS, 10);
    const inserted = await pool.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
      [DEMO_NAME, DEMO_EMAIL, hash]
    );
    userId = inserted.rows[0].id;
  }

  const today = getTodayInTimezone(config.appTimezone);
  const rng = createRng(20261015);
  let insertedCount = 0;

  // Seed the last 60 days, skipping occasional days and slots for realistic charts and reports.
  for (let daysAgo = 59; daysAgo >= 0; daysAgo -= 1) {
    if (rng() < 0.1) {
      continue;
    }

    const readingDate = subtractDays(today, daysAgo);
    for (const slot of SLOT_VALUES) {
      if (rng() < 0.25) {
        continue;
      }

      const value = Math.floor(70 + rng() * 151); // 70..220 inclusive
      const res = await pool.query(
        `INSERT INTO readings (user_id, reading_date, slot, value)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, reading_date, slot) DO NOTHING`,
        [userId, readingDate, slot, value]
      );
      insertedCount += res.rowCount;
    }
  }

  console.log(`Demo seed ready (${DEMO_EMAIL}): inserted ${insertedCount} new readings.`);
}

try {
  await seedDemo();
} catch (err) {
  console.error('Demo seed failed:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
