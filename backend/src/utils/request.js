import mongoose from 'mongoose';
import { ApiError } from './ApiError.js';

/**
 * Wrap async Express handlers and forward errors to errorHandler.
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Validate a MongoDB ObjectId string and throw 400 INVALID_ID if malformed.
 */
export function assertValidObjectId(id, label = 'id') {
  if (typeof id !== 'string' || !mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'INVALID_ID', `Invalid ${label}`);
  }
  return new mongoose.Types.ObjectId(id);
}

/**
 * Parse request data with a Zod schema, throwing 400 VALIDATION_ERROR on failure.
 */
export function parseWithSchema(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) {
    const fields = {};
    for (const issue of result.error.issues) {
      const key = issue.path.length > 0 ? issue.path.join('.') : '_root';
      if (!fields[key]) {
        fields[key] = issue.message;
      }
    }
    throw new ApiError(400, 'VALIDATION_ERROR', 'Validation failed', fields);
  }
  return result.data;
}

/**
 * Parse page and limit query params with defaults (page=1, limit=10, max=50).
 */
export function parsePagination(query = {}) {
  const rawPage = query.page === undefined ? 1 : Number(query.page);
  const rawLimit = query.limit === undefined ? 10 : Number(query.limit);

  if (!Number.isInteger(rawPage) || rawPage < 1) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid pagination parameters', {
      page: 'page must be a positive integer',
    });
  }
  if (!Number.isInteger(rawLimit) || rawLimit < 1 || rawLimit > 50) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid pagination parameters', {
      limit: 'limit must be an integer between 1 and 50',
    });
  }

  return {
    page: rawPage,
    limit: rawLimit,
    skip: (rawPage - 1) * rawLimit,
  };
}

/**
 * Build standard list response payload { items, pagination }.
 */
export function buildPaginationResult(items, total, { page, limit }) {
  return {
    items,
    pagination: {
      page,
      limit,
      total,
      pages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

/**
 * Escape user search text before passing to MongoDB $regex.
 */
export function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
