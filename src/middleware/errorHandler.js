import { logger } from '../utils/logger.js';

/**
 * Production-ready error handling middleware
 */
export function errorHandler(err, req, res, next) {
  // Log error with context
  logger.error('Request error', err, {
    method: req.method,
    path: req.path,
    ip: req.ip,
    body: req.body,
    query: req.query,
    params: req.params
  });

  // Don't leak error details in production
  const isDevelopment = process.env.NODE_ENV === 'development';
  const isProduction = process.env.NODE_ENV === 'production';

  // Handle specific error types
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Validation Error',
      message: err.message,
      details: isDevelopment ? err.details : undefined
    });
  }

  if (err.name === 'UnauthorizedError' || err.status === 401) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: err.message || 'Authentication required'
    });
  }

  if (err.name === 'ForbiddenError' || err.status === 403) {
    return res.status(403).json({
      error: 'Forbidden',
      message: err.message || 'Access denied'
    });
  }

  if (err.name === 'NotFoundError' || err.status === 404) {
    return res.status(404).json({
      error: 'Not Found',
      message: err.message || 'Resource not found'
    });
  }

  // Database errors
  if (err.code === '23505') { // Unique violation
    return res.status(409).json({
      error: 'Conflict',
      message: 'Resource already exists'
    });
  }

  if (err.code === '23503') { // Foreign key violation
    return res.status(400).json({
      error: 'Invalid Reference',
      message: 'Referenced resource does not exist'
    });
  }

  // Blockchain errors
  if (err.code === 'INSUFFICIENT_FUNDS' || err.message?.includes('insufficient funds')) {
    return res.status(402).json({
      error: 'Insufficient Funds',
      message: 'Not enough funds to complete transaction'
    });
  }

  if (err.code === 'UNPREDICTABLE_GAS_LIMIT' || err.message?.includes('revert')) {
    return res.status(400).json({
      error: 'Transaction Failed',
      message: isDevelopment ? err.message : 'Smart contract transaction failed'
    });
  }

  // Default error response
  const status = err.status || err.statusCode || 500;
  const message = isProduction && status === 500 
    ? 'Internal server error' 
    : err.message || 'An error occurred';

  res.status(status).json({
    error: err.name || 'Error',
    message,
    ...(isDevelopment && {
      stack: err.stack,
      details: err.details
    })
  });
}

/**
 * Async error wrapper for route handlers
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * 404 handler
 */
export function notFoundHandler(req, res) {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.path} not found`
  });
}

