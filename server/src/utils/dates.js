const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Returns today's calendar date (YYYY-MM-DD) in the given IANA timezone.
 */
export function getTodayInTimezone(timeZone = 'Asia/Kolkata') {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/**
 * Validates that a string is both formatted as YYYY-MM-DD and represents a real calendar date.
 */
export function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_REGEX.test(value)) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  // Round-trip via UTC so invalid dates like 2026-02-30 or 2026-04-31 do not silently roll over.
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

function padTwo(value) {
  return String(value).padStart(2, '0');
}

function formatDate(year, month, day) {
  return `${String(year).padStart(4, '0')}-${padTwo(month)}-${padTwo(day)}`;
}

/**
 * Returns the single-day { from, to } range for a YYYY-MM-DD date string.
 */
export function getDailyRange(dateStr) {
  return { from: dateStr, to: dateStr };
}

/**
 * Returns the month-to-date { from, to } range from the 1st of dateStr's month through dateStr.
 */
export function getMonthToDateRange(dateStr) {
  const [year, month] = dateStr.split('-').map(Number);
  return {
    from: formatDate(year, month, 1),
    to: dateStr,
  };
}

/**
 * Returns the full previous calendar month { from, to } range for a YYYY-MM-DD date string.
 */
export function getPreviousMonthRange(dateStr) {
  const [year, month] = dateStr.split('-').map(Number);
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const lastDay = new Date(Date.UTC(year, month - 1, 0)).getUTCDate();

  return {
    from: formatDate(prevYear, prevMonth, 1),
    to: formatDate(prevYear, prevMonth, lastDay),
  };
}
