const logger = require('../utils/logger');

function errorMiddleware(err, req, res, _next) {
  const statusCode = err.statusCode || (err.code === 'LIMIT_FILE_SIZE' ? 400 : 500);
  const message =
    err.code === 'LIMIT_FILE_SIZE'
      ? 'File size exceeds the maximum allowed limit.'
      : err.message || 'Internal Server Error';

  if (statusCode >= 500) {
    logger.error(`${req.method} ${req.originalUrl} -> ${err.stack || err.message}`);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && err.details ? { details: err.details } : {})
  });
}

module.exports = { errorMiddleware };
