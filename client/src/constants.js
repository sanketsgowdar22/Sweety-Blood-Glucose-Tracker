export const SLOTS = [
  { value: 'MORNING_FASTING', label: 'Morning (fasting)' },
  { value: 'AFTER_BREAKFAST', label: 'After breakfast' },
  { value: 'AFTER_LUNCH', label: 'After lunch' },
  { value: 'AFTER_DINNER', label: 'After dinner' },
];

export const MIN_VALUE = 40;
export const MAX_VALUE = 600;

export const RANGE = {
  LOW_BELOW: 70,
  HIGH_ABOVE: 180,
};

/**
 * Maps a glucose value (mg/dl) to a neutral display status token key and label.
 */
export function glucoseStatus(value) {
  if (value < RANGE.LOW_BELOW) {
    return { key: 'low', label: 'Below range' };
  }
  if (value > RANGE.HIGH_ABOVE) {
    return { key: 'high', label: 'Above range' };
  }
  return { key: 'in-range', label: 'In range' };
}
