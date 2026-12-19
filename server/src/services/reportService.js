import config from '../config.js';
import { SLOT_LABELS } from '../constants.js';
import pool from '../db.js';
import { AppError } from '../utils/AppError.js';
import {
  getDailyRange,
  getMonthToDateRange,
  getPreviousMonthRange,
  getTodayInTimezone,
  isValidDateString,
} from '../utils/dates.js';

const SLOT_ORDER_SQL = `CASE slot
  WHEN 'MORNING_FASTING' THEN 1
  WHEN 'AFTER_BREAKFAST' THEN 2
  WHEN 'AFTER_LUNCH' THEN 3
  ELSE 4
END`;

function resolveReportDate(rawDate) {
  if (rawDate === undefined || rawDate === null || rawDate === '') {
    return getTodayInTimezone(config.appTimezone);
  }
  if (!isValidDateString(rawDate)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please select a valid date.', 'date');
  }
  return rawDate;
}

async function getPeriodStats(userId, from, to) {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS count,
            MAX(value) AS highest,
            MIN(value) AS lowest,
            ROUND(AVG(value)::numeric, 1) AS average
     FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
    [userId, from, to]
  );

  const row = rows[0];
  if (row.count === 0) {
    return { count: 0, highest: null, lowest: null, average: null };
  }

  // pg returns ROUND(AVG(...), 1) as a string, so convert stats to numbers.
  return {
    count: row.count,
    highest: Number(row.highest),
    lowest: Number(row.lowest),
    average: Number(row.average),
  };
}

async function buildSummaryReport(type, getRange, userId, rawDate) {
  const date = resolveReportDate(rawDate);
  const { from, to } = getRange(date);
  const stats = await getPeriodStats(userId, from, to);

  return {
    type,
    from,
    to,
    ...stats,
  };
}

export async function getDailyReport(userId, rawDate) {
  const summary = await buildSummaryReport('daily', getDailyRange, userId, rawDate);

  const { rows } = await pool.query(
    `SELECT id, slot, value
     FROM readings
     WHERE user_id = $1 AND reading_date = $2
     ORDER BY ${SLOT_ORDER_SQL}`,
    [userId, summary.from]
  );

  return {
    ...summary,
    readings: rows.map((row) => ({
      id: row.id,
      slot: row.slot,
      slotLabel: SLOT_LABELS[row.slot],
      value: row.value,
    })),
  };
}

export async function getMonthToDateReport(userId, rawDate) {
  return buildSummaryReport('month-to-date', getMonthToDateRange, userId, rawDate);
}

export async function getMonthlyReport(userId, rawDate) {
  return buildSummaryReport('monthly', getPreviousMonthRange, userId, rawDate);
}

export async function getChartReport(userId, rawRange, rawDate) {
  const range = rawRange === undefined || rawRange === '' ? 'month-to-date' : rawRange;
  if (range !== 'month-to-date' && range !== 'previous-month') {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Range must be month-to-date or previous-month.',
      'range'
    );
  }

  const date = resolveReportDate(rawDate);
  const { from, to } =
    range === 'month-to-date' ? getMonthToDateRange(date) : getPreviousMonthRange(date);

  const { rows } = await pool.query(
    `SELECT reading_date,
            ROUND(AVG(value)::numeric, 1) AS average,
            json_object_agg(slot, value)  AS readings
     FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3
     GROUP BY reading_date
     ORDER BY reading_date ASC`,
    [userId, from, to]
  );

  return {
    range,
    from,
    to,
    points: rows.map((row) => ({
      date: row.reading_date,
      readings: row.readings,
      average: Number(row.average),
    })),
  };
}
