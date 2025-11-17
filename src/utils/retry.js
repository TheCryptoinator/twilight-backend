import { logger } from './logger.js';

/**
 * Retry utility for async operations
 */
export async function retry(
  fn,
  options = {}
) {
  const {
    maxAttempts = 3,
    delay = 1000,
    backoff = 2,
    onRetry = null,
    shouldRetry = null
  } = options;

  let lastError;
  
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      // Check if we should retry this error
      if (shouldRetry && !shouldRetry(error, attempt)) {
        throw error;
      }
      
      // Don't retry on last attempt
      if (attempt === maxAttempts) {
        break;
      }
      
      // Calculate delay with exponential backoff
      const waitTime = delay * Math.pow(backoff, attempt - 1);
      
      logger.warn(`Retry attempt ${attempt}/${maxAttempts} after ${waitTime}ms`, {
        error: error.message,
        attempt,
        maxAttempts
      });
      
      if (onRetry) {
        onRetry(error, attempt, waitTime);
      }
      
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
  }
  
  throw lastError;
}

/**
 * Retry with specific error handling for network/blockchain operations
 */
export async function retryWithBackoff(fn, context = '') {
  return retry(fn, {
    maxAttempts: 3,
    delay: 1000,
    backoff: 2,
    shouldRetry: (error, attempt) => {
      // Retry on network errors, timeouts, and rate limits
      if (error.code === 'ECONNREFUSED' || 
          error.code === 'ETIMEDOUT' ||
          error.code === 'ENOTFOUND' ||
          error.message?.includes('timeout') ||
          error.message?.includes('rate limit') ||
          error.code === 'UNPREDICTABLE_GAS_LIMIT') {
        return true;
      }
      
      // Don't retry on validation errors
      if (error.code === 'INVALID_ARGUMENT' || 
          error.code === 'MISSING_ARGUMENT' ||
          error.name === 'ValidationError') {
        return false;
      }
      
      return true;
    },
    onRetry: (error, attempt, waitTime) => {
      logger.warn(`Retrying ${context}`, {
        attempt,
        waitTime,
        error: error.message
      });
    }
  });
}

