import { ApiError } from '../utils/ApiError.js';

/**
 * Forward unmatched routes to the centralized error handler as 404.
 */
export function notFoundHandler(req, _res, next) {
  next(new ApiError(404, 'NOT_FOUND', `Route not found: ${req.method} ${req.originalUrl}`));
}
