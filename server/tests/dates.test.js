import {
  getDailyRange,
  getMonthToDateRange,
  getPreviousMonthRange,
  isValidDateString,
} from '../src/utils/dates.js';

describe('date range helpers', () => {
  test('computes daily, month-to-date, and previous month ranges for 2026-10-15', () => {
    expect(getDailyRange('2026-10-15')).toEqual({
      from: '2026-10-15',
      to: '2026-10-15',
    });
    expect(getMonthToDateRange('2026-10-15')).toEqual({
      from: '2026-10-01',
      to: '2026-10-15',
    });
    expect(getPreviousMonthRange('2026-10-15')).toEqual({
      from: '2026-09-01',
      to: '2026-09-30',
    });
  });

  test('rolls January back to December of the previous year', () => {
    expect(getPreviousMonthRange('2026-01-10')).toEqual({
      from: '2025-12-01',
      to: '2025-12-31',
    });
  });

  test('handles leap-year February (2028-02-29)', () => {
    expect(getPreviousMonthRange('2028-03-05')).toEqual({
      from: '2028-02-01',
      to: '2028-02-29',
    });
    expect(getMonthToDateRange('2028-02-29')).toEqual({
      from: '2028-02-01',
      to: '2028-02-29',
    });
  });

  test('handles 31-day to 30-day month transitions', () => {
    expect(getPreviousMonthRange('2026-05-10')).toEqual({
      from: '2026-04-01',
      to: '2026-04-30',
    });
  });

  test('returns a single-day month-to-date range on the 1st of a month', () => {
    expect(getMonthToDateRange('2026-10-01')).toEqual({
      from: '2026-10-01',
      to: '2026-10-01',
    });
  });
});

describe('isValidDateString', () => {
  test('accepts valid YYYY-MM-DD dates including leap day 2028-02-29', () => {
    expect(isValidDateString('2026-10-15')).toBe(true);
    expect(isValidDateString('2028-02-29')).toBe(true);
  });

  test('rejects invalid calendar dates and malformed strings', () => {
    expect(isValidDateString('2026-02-30')).toBe(false);
    expect(isValidDateString('2026-02-29')).toBe(false);
    expect(isValidDateString('2026-04-31')).toBe(false);
    expect(isValidDateString('2026-13-01')).toBe(false);
    expect(isValidDateString('15-10-2026')).toBe(false);
    expect(isValidDateString('')).toBe(false);
    expect(isValidDateString(null)).toBe(false);
  });
});
