/**
 * Fallback handler for unknown routes.
 */
export function notFoundHandler(req, res) {
  res.status(404).json({
    error: 'Not Found',
    path: req.originalUrl,
  });
}

/**
 * Centralized Express error handler.
 * Never exposes stack traces or internal 500 error details in production.
 */
export function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || err.status || 500;
  const isProd = process.env.NODE_ENV === 'production';

  if (statusCode === 413) {
    return res.status(413).json({ error: 'Request payload too large.' });
  }

  if (statusCode >= 500 && isProd) {
    return res.status(statusCode).json({ error: 'Internal Server Error' });
  }

  res.status(statusCode).json({
    error: err.message || 'Internal Server Error',
  });
}
