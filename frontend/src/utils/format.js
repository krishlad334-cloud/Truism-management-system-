const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/**
 * Format integer paise as Indian Rupees (INR).
 */
export function formatINR(paise) {
  const num = Number(paise);
  if (!Number.isFinite(num)) return '₹0';
  return inrFormatter.format(num / 100);
}

/**
 * Convert a rupee string/number entered in an admin form to integer paise.
 */
export function rupeesToPaise(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return NaN;
  return Math.round(parsed * 100);
}

/**
 * Convert integer paise back to a plain rupee string for edit form inputs.
 */
export function paiseToRupeesInput(paise) {
  const num = Number(paise);
  if (!Number.isFinite(num)) return '';
  return String(num / 100);
}

const dateOnlyFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'UTC',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

/**
 * Format a YYYY-MM-DD date-only string reliably without browser timezone drift.
 */
export function formatDateOnly(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return '—';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [y, m, d] = parts;
  return dateOnlyFormatter.format(new Date(Date.UTC(y, m - 1, d)));
}

const dateTimeISTFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/**
 * Format an ISO timestamp in Asia/Kolkata.
 */
export function formatDateTimeIST(isoStr) {
  if (!isoStr) return '—';
  const dt = new Date(isoStr);
  if (Number.isNaN(dt.getTime())) return '—';
  return `${dateTimeISTFormatter.format(dt)} IST`;
}

/**
 * Return today's YYYY-MM-DD calendar date in Asia/Kolkata.
 */
export function todayIST() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/**
 * Generate a URL-friendly lowercase hyphen slug from a title or name.
 */
export function toSlug(text) {
  return String(text || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
