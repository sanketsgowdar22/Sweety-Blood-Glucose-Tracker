import config from '../config.js';
import { MAX_READINGS_PER_DAY, SLOT_LABELS } from '../constants.js';
import pool from '../db.js';
import { AppError } from '../utils/AppError.js';
import { getTodayInTimezone, isValidDateString } from '../utils/dates.js';
import { validateReadingInput } from '../validators/readingValidator.js';

const SLOT_ORDER_SQL = `CASE slot
  WHEN 'MORNING_FASTING' THEN 1
  WHEN 'AFTER_BREAKFAST' THEN 2
  WHEN 'AFTER_LUNCH' THEN 3
  ELSE 4
END`;

function formatReading(row) {
  return {
    id: row.id,
    date: row.reading_date,
    slot: row.slot,
    slotLabel: SLOT_LABELS[row.slot],
    value: row.value,
  };
}

function duplicateSlotError(slot) {
  return new AppError(
    409,
    'DUPLICATE_SLOT',
    `You already have an ${SLOT_LABELS[slot]} reading for this date.`,
    'slot'
  );
}

function parseReadingId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(404, 'NOT_FOUND', 'Reading not found.');
  }
  return id;
}

/**
 * Checks per-day cap and slot uniqueness before writing.
 * excludeReadingId lets updates keep their own slot or stay on a full 4-reading day.
 */
async function ensureDayAndSlotRules(userId, date, slot, excludeReadingId = null) {
  const countParams = excludeReadingId ? [userId, date, excludeReadingId] : [userId, date];
  const countFilter = excludeReadingId ? 'AND id <> $3' : '';

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS count
     FROM readings
     WHERE user_id = $1 AND reading_date = $2 ${countFilter}`,
    countParams
  );

  if (countResult.rows[0].count >= MAX_READINGS_PER_DAY) {
    throw new AppError(
      409,
      'MAX_READINGS_PER_DAY',
      'You can add only 4 readings per day.',
      'date'
    );
  }

  const slotParams = excludeReadingId
    ? [userId, date, slot, excludeReadingId]
    : [userId, date, slot];
  const slotFilter = excludeReadingId ? 'AND id <> $4' : '';

  const existingSlot = await pool.query(
    `SELECT id
     FROM readings
     WHERE user_id = $1 AND reading_date = $2 AND slot = $3 ${slotFilter}`,
    slotParams
  );

  if (existingSlot.rows.length > 0) {
    throw duplicateSlotError(slot);
  }
}

function parsePaginationInt(rawValue, defaultValue, min, max, errorMessage, field) {
  if (rawValue === undefined || rawValue === '') {
    return defaultValue;
  }

  const trimmed = typeof rawValue === 'string' ? rawValue.trim() : rawValue;
  const parsed =
    typeof trimmed === 'number' || (typeof trimmed === 'string' && trimmed !== '')
      ? Number(trimmed)
      : NaN;

  if (!Number.isInteger(parsed) || parsed < min || (max !== null && parsed > max)) {
    throw new AppError(400, 'VALIDATION_ERROR', errorMessage, field);
  }
  return parsed;
}

export async function listReadings(userId, query = {}) {
  const { date: dateFilter, page: rawPage, limit: rawLimit } = query;

  let normalizedDate = null;
  if (dateFilter !== undefined && dateFilter !== '') {
    if (!isValidDateString(dateFilter)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Please select a date.', 'date');
    }
    normalizedDate = dateFilter;
  }

  const page = parsePaginationInt(
    rawPage,
    1,
    1,
    null,
    'Page must be a whole number of 1 or more.',
    'page'
  );
  const limit = parsePaginationInt(
    rawLimit,
    20,
    1,
    100,
    'Limit must be a whole number between 1 and 100.',
    'limit'
  );
  const offset = (page - 1) * limit;

  const [dataResult, countResult] = await Promise.all([
    pool.query(
      `SELECT id, reading_date, slot, value
       FROM readings
       WHERE user_id = $1 AND ($2::date IS NULL OR reading_date = $2)
       ORDER BY reading_date DESC, ${SLOT_ORDER_SQL}, id
       LIMIT $3 OFFSET $4`,
      [userId, normalizedDate, limit, offset]
    ),
    pool.query(
      `SELECT COUNT(*)::int AS total
       FROM readings
       WHERE user_id = $1 AND ($2::date IS NULL OR reading_date = $2)`,
      [userId, normalizedDate]
    ),
  ]);

  const total = countResult.rows[0].total;
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    data: dataResult.rows.map(formatReading),
    page,
    limit,
    total,
    totalPages,
  };
}

export async function createReading(userId, input) {
  const today = getTodayInTimezone(config.appTimezone);
  const { date, slot, value } = validateReadingInput(input, today);

  await ensureDayAndSlotRules(userId, date, slot);

  try {
    const { rows } = await pool.query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4)
       RETURNING id, reading_date, slot, value`,
      [userId, date, slot, value]
    );
    return formatReading(rows[0]);
  } catch (err) {
    // Convert concurrent unique-constraint race into the same friendly slot error.
    if (err.code === '23505') {
      throw duplicateSlotError(slot);
    }
    throw err;
  }
}

export async function updateReading(userId, rawId, input) {
  const readingId = parseReadingId(rawId);

  // Return 404 (never 403) when a reading belongs to another user so IDs cannot be probed.
  const existing = await pool.query(
    `SELECT id
     FROM readings
     WHERE id = $1 AND user_id = $2`,
    [readingId, userId]
  );
  if (existing.rows.length === 0) {
    throw new AppError(404, 'NOT_FOUND', 'Reading not found.');
  }

  const today = getTodayInTimezone(config.appTimezone);
  const { date, slot, value } = validateReadingInput(input, today);

  await ensureDayAndSlotRules(userId, date, slot, readingId);

  try {
    const { rows } = await pool.query(
      `UPDATE readings
       SET reading_date = $1, slot = $2, value = $3, updated_at = now()
       WHERE id = $4 AND user_id = $5
       RETURNING id, reading_date, slot, value`,
      [date, slot, value, readingId, userId]
    );
    if (rows.length === 0) {
      throw new AppError(404, 'NOT_FOUND', 'Reading not found.');
    }
    return formatReading(rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      throw duplicateSlotError(slot);
    }
    throw err;
  }
}

export async function deleteReading(userId, rawId) {
  const readingId = parseReadingId(rawId);

  const { rows } = await pool.query(
    `DELETE FROM readings
     WHERE id = $1 AND user_id = $2
     RETURNING id`,
    [readingId, userId]
  );

  if (rows.length === 0) {
    throw new AppError(404, 'NOT_FOUND', 'Reading not found.');
  }
}
