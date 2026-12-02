/**
 * Send a standardized success response envelope.
 */
export function sendSuccess(res, data, statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    data,
  });
}

/**
 * Send a standardized error response envelope.
 */
export function sendError(res, statusCode, code, message, fields) {
  const error = { code, message };
  if (fields && Object.keys(fields).length > 0) {
    error.fields = fields;
  }
  return res.status(statusCode).json({
    success: false,
    error,
  });
}
