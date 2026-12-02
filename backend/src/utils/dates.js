const IST_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Return today's YYYY-MM-DD calendar date interpreted in Asia/Kolkata.
 */
export function todayIST() {
  return IST_FORMATTER.format(new Date());
}

/**
 * Add an integer number of days to a YYYY-MM-DD calendar date string.
 */
export function addDaysToDateOnly(dateStr, offsetDays) {
  const [year, month, day] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day + offsetDays));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Return true if departure date is strictly after today in Asia/Kolkata.
 */
export function isFutureDateIST(dateStr) {
  return dateStr > todayIST();
}

/**
 * Return true if a trip starting on travelDate spanning `days` calendar days has fully ended in Asia/Kolkata.
 * Trip runs from travelDate through travelDate + (days - 1).
 */
export function hasTripEndedIST(travelDate, days) {
  const lastDay = addDaysToDateOnly(travelDate, days - 1);
  return todayIST() > lastDay;
}

/**
 * Check whether two inclusive trip date ranges [startA, startA+daysA-1] and [startB, startB+daysB-1] overlap.
 */
export function dateRangesOverlap(startA, daysA, startB, daysB) {
  const endA = addDaysToDateOnly(startA, daysA - 1);
  const endB = addDaysToDateOnly(startB, daysB - 1);
  return startA <= endB && startB <= endA;
}
