export const SLOTS = {
  MORNING_FASTING: 'MORNING_FASTING',
  AFTER_BREAKFAST: 'AFTER_BREAKFAST',
  AFTER_LUNCH: 'AFTER_LUNCH',
  AFTER_DINNER: 'AFTER_DINNER',
};

export const SLOT_VALUES = Object.values(SLOTS);

export const SLOT_LABELS = {
  [SLOTS.MORNING_FASTING]: 'Morning (fasting)',
  [SLOTS.AFTER_BREAKFAST]: 'After breakfast',
  [SLOTS.AFTER_LUNCH]: 'After lunch',
  [SLOTS.AFTER_DINNER]: 'After dinner',
};

export const SLOT_ORDER = {
  [SLOTS.MORNING_FASTING]: 1,
  [SLOTS.AFTER_BREAKFAST]: 2,
  [SLOTS.AFTER_LUNCH]: 3,
  [SLOTS.AFTER_DINNER]: 4,
};

export const MIN_VALUE = 40;
export const MAX_VALUE = 600;
export const MAX_READINGS_PER_DAY = 4;
