/**
 * 404 handler for unmatched API routes.
 */
function notFoundHandler(req, res) {
  return res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
}

/**
 * Global error handler middleware.
 * Normalizes Mongoose ValidationError, Duplicate Key (11000), and CastError
 * without exposing raw database errors or stack traces.
 */
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors || {}).map((item) => item.message);
    return res.status(400).json({
      success: false,
      message: errors.length > 0 ? errors.join(' ') : 'Validation error.',
      errors
    });
  }

  if (err.code === 11000) {
    const fields = Object.keys(err.keyValue || {});
    const fieldLabel = fields.length > 0 ? fields.join(', ') : 'field';
    return res.status(409).json({
      success: false,
      message: `Duplicate value for ${fieldLabel}. Please use a different value.`
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid ${err.path || 'ID'} format.`
    });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON request body.'
    });
  }

  const statusCode = err.statusCode && err.statusCode >= 400 ? err.statusCode : 500;
  const message =
    statusCode < 500 && err.message
      ? err.message
      : 'An unexpected server error occurred.';

  if (statusCode >= 500) {
    console.error('[ServerError]', err.message);
  }

  return res.status(statusCode).json({
    success: false,
    message
  });
}

module.exports = {
  notFoundHandler,
  errorHandler
};
