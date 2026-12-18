import { validateReadingInput } from '../src/validators/readingValidator.js';

const TODAY = '2026-10-15';

function expectValidationError(input, expectedMessage, expectedField) {
  try {
    validateReadingInput(input, TODAY);
    throw new Error('Expected validateReadingInput to throw');
  } catch (err) {
    expect(err.status).toBe(400);
    expect(err.message).toBe(expectedMessage);
    expect(err.field).toBe(expectedField);
  }
}

describe('validateReadingInput', () => {
  test('accepts minimum boundary 40, maximum boundary 600, numeric strings, and today', () => {
    expect(
      validateReadingInput({ date: TODAY, slot: 'MORNING_FASTING', value: 40 }, TODAY)
    ).toEqual({
      date: TODAY,
      slot: 'MORNING_FASTING',
      value: 40,
    });

    expect(
      validateReadingInput({ date: TODAY, slot: 'AFTER_DINNER', value: '600' }, TODAY)
    ).toEqual({
      date: TODAY,
      slot: 'AFTER_DINNER',
      value: 600,
    });
  });

  test('rejects empty or missing value', () => {
    expectValidationError(
      { date: TODAY, slot: 'MORNING_FASTING', value: '' },
      'Please enter a glucose value.',
      'value'
    );
    expectValidationError(
      { date: TODAY, slot: 'MORNING_FASTING', value: '   ' },
      'Please enter a glucose value.',
      'value'
    );
    expectValidationError(
      { date: TODAY, slot: 'MORNING_FASTING' },
      'Please enter a glucose value.',
      'value'
    );
  });

  test('rejects values below 40, above 600, decimals, and non-numeric text', () => {
    for (const badValue of [39, 601, 100.5, '100.5', 'abc', 0]) {
      expectValidationError(
        { date: TODAY, slot: 'AFTER_LUNCH', value: badValue },
        'Value must be between 40 and 600 mg/dl.',
        'value'
      );
    }
  });

  test('rejects missing or invalid calendar dates', () => {
    for (const badDate of ['', undefined, '15-10-2026', '2026-02-30']) {
      expectValidationError(
        { date: badDate, slot: 'MORNING_FASTING', value: 110 },
        'Please select a date.',
        'date'
      );
    }
  });

  test('rejects future dates', () => {
    expectValidationError(
      { date: '2026-10-16', slot: 'MORNING_FASTING', value: 110 },
      'Date cannot be in the future.',
      'date'
    );
  });

  test('rejects missing or unknown slots', () => {
    for (const badSlot of ['', undefined, 'BEDTIME']) {
      expectValidationError(
        { date: TODAY, slot: badSlot, value: 110 },
        'Please select a time slot.',
        'slot'
      );
    }
  });

  test('checks required fields before value rules and value rules before future date', () => {
    expectValidationError(
      { date: '2026-10-20', slot: '', value: 'abc' },
      'Please select a time slot.',
      'slot'
    );
    expectValidationError(
      { date: '2026-10-20', slot: 'MORNING_FASTING', value: 'abc' },
      'Value must be between 40 and 600 mg/dl.',
      'value'
    );
  });
});
