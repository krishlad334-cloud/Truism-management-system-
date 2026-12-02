export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_DIGITS_REGEX = /^\d{7,15}$/;
export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
export const IMAGE_URL_REGEX = /^(https:\/\/\S+|\/[A-Za-z0-9._~/-]+)$/;

/**
 * Validate that a value is a finite integer.
 */
export function isInteger(value) {
  return typeof value === 'number' && Number.isInteger(value);
}

/**
 * Validate that a string is a real calendar date formatted as YYYY-MM-DD.
 */
export function isValidDateOnly(value) {
  if (typeof value !== 'string' || !DATE_ONLY_REGEX.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

/**
 * Validate an image URL as HTTPS or a safe local public path.
 */
export function isValidImageUrl(value) {
  return typeof value === 'string' && IMAGE_URL_REGEX.test(value.trim());
}

/**
 * Standard Mongoose schema options stripping __v and sensitive keys on serialization.
 */
export function baseSchemaOptions(collection, { timestamps = true, hiddenFields = [] } = {}) {
  const transform = (_doc, ret) => {
    delete ret.__v;
    for (const field of hiddenFields) {
      delete ret[field];
    }
    return ret;
  };

  return {
    collection,
    timestamps,
    autoIndex: false,
    autoCreate: false,
    toJSON: { transform },
    toObject: { transform },
  };
}
