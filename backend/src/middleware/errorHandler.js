import { ApiError } from '../utils/ApiError.js';
import { sendError } from '../utils/response.js';

function formatZodFields(issues) {
  const fields = {};
  for (const issue of issues) {
    const key = issue.path.length > 0 ? issue.path.join('.') : '_root';
    if (!fields[key]) {
      fields[key] = issue.message;
    }
  }
  return fields;
}

/**
 * Centralized Express error handler returning the standard TripNova error envelope.
 */
export function errorHandler(err, _req, res, _next) {
  if (err instanceof ApiError) {
    return sendError(res, err.statusCode, err.code, err.message, err.fields);
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return sendError(res, 400, 'INVALID_JSON', 'Malformed JSON request body');
  }

  if (err?.name === 'ZodError' && Array.isArray(err.issues)) {
    return sendError(
      res,
      400,
      'VALIDATION_ERROR',
      'Request validation failed',
      formatZodFields(err.issues)
    );
  }

  if (err?.name === 'CastError') {
    return sendError(res, 400, 'INVALID_ID', `Invalid identifier for ${err.path || 'field'}`);
  }

  if (err?.name === 'ValidationError' && err.errors) {
    const fields = {};
    for (const [key, detail] of Object.entries(err.errors)) {
      fields[key] = detail.message;
    }
    return sendError(res, 400, 'VALIDATION_ERROR', 'Validation failed', fields);
  }

  if (err?.code === 11000) {
    const keyValue = err.keyValue || {};
    const fields = {};
    for (const key of Object.keys(keyValue)) {
      fields[key] = `${key} already exists`;
    }
    return sendError(res, 409, 'CONFLICT', 'Resource already exists', fields);
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('[UnhandledError]', err);
  }

  return sendError(res, 500, 'INTERNAL_ERROR', 'An unexpected error occurred');
}
