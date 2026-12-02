/**
 * Custom API error carrying HTTP status code, machine-readable code, and optional field map.
 */
export class ApiError extends Error {
  constructor(statusCode, code, message, fields) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    if (fields && Object.keys(fields).length > 0) {
      this.fields = fields;
    }
  }
}
