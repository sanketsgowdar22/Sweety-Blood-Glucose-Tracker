import { MAX_VALUE, MIN_VALUE, SLOT_VALUES } from '../constants.js';
import { AppError } from '../utils/AppError.js';
import { isValidDateString } from '../utils/dates.js';

/**
 * Validates reading input purely (no DB access) in spec check order:
 * 1. Required fields (value, date, slot)
 * 2. Value rules (whole number between 40 and 600 inclusive)
 * 3. Future date check against todayStr (YYYY-MM-DD)
 */
export function validateReadingInput(input = {}, todayStr) {
  const { value, date, slot } = input;

  if (value === undefined || value === null || (typeof value === 'string' && value.trim() === '')) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please enter a glucose value.', 'value');
  }

  if (!isValidDateString(date)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please select a date.', 'date');
  }

  if (typeof slot !== 'string' || !SLOT_VALUES.includes(slot)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please select a time slot.', 'slot');
  }

  const rawValue = typeof value === 'string' ? value.trim() : value;
  const parsedValue =
    typeof rawValue === 'number' || typeof rawValue === 'string' ? Number(rawValue) : NaN;

  if (!Number.isInteger(parsedValue) || parsedValue < MIN_VALUE || parsedValue > MAX_VALUE) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Value must be between 40 and 600 mg/dl.',
      'value'
    );
  }

  if (date > todayStr) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Date cannot be in the future.', 'date');
  }

  return {
    date,
    slot,
    value: parsedValue,
  };
}
