import { describe, expect, test } from 'vitest';
import { getErrorMessage } from '../api/client.js';
import { toChartData } from '../components/ReadingsChart.jsx';

describe('getErrorMessage', () => {
  test('returns the server error message when present', () => {
    expect(
      getErrorMessage({
        response: { data: { error: { message: 'Date cannot be in the future.' } } },
      })
    ).toBe('Date cannot be in the future.');
  });

  test('returns the generic fallback when no server error message exists', () => {
    expect(getErrorMessage(new Error('Network Error'))).toBe(
      'Something went wrong. Please try again.'
    );
    expect(getErrorMessage(null)).toBe('Something went wrong. Please try again.');
  });
});

describe('toChartData', () => {
  test('transforms chart API points including single-slot days', () => {
    const points = [
      {
        date: '2026-10-01',
        readings: { MORNING_FASTING: 96, AFTER_LUNCH: 150 },
        average: 123,
      },
      {
        date: '2026-10-02',
        readings: { AFTER_DINNER: 162 },
        average: 162,
      },
    ];

    expect(toChartData(points)).toEqual([
      { date: '2026-10-01', MORNING_FASTING: 96, AFTER_LUNCH: 150 },
      { date: '2026-10-02', AFTER_DINNER: 162 },
    ]);
    expect(toChartData([])).toEqual([]);
  });
});
