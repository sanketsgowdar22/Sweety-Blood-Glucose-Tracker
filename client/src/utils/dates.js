const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function parseLocalDate(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/**
 * Returns today's calendar date as YYYY-MM-DD using en-CA formatting.
 */
export function getTodayDateString() {
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/**
 * Shifts a YYYY-MM-DD string by deltaDays without UTC timezone off-by-one issues.
 */
export function shiftDateString(dateStr, deltaDays) {
  const [year, month, day] = dateStr.split('-').map(Number);
  const dt = new Date(year, month - 1, day + deltaDays);
  const y = String(dt.getFullYear()).padStart(4, '0');
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Formats a YYYY-MM-DD string as '15 Oct 2026' without local-timezone Date shifts.
 */
export function formatDisplayDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') {
    return '';
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) {
    return dateStr;
  }
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/**
 * Formats a YYYY-MM-DD string as '15 Oct' for compact Day Rail summary copy.
 */
export function formatShortDay(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') {
    return '';
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) {
    return dateStr;
  }
  return `${day} ${MONTHS[month - 1]}`;
}

/**
 * Formats a YYYY-MM-DD string as 'Thu, 15 Oct 2026' using local date parts.
 */
export function formatRailHeading(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') {
    return '';
  }
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parseLocalDate(dateStr));
}

export function formatDateRange(from, to) {
  if (!from || !to) {
    return '';
  }
  if (from === to) {
    return formatDisplayDate(from);
  }
  return `${formatDisplayDate(from)} – ${formatDisplayDate(to)}`;
}
