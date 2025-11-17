/**
 * Structured logging utility for production
 */
class Logger {
  constructor() {
    this.logLevel = process.env.LOG_LEVEL || 'info';
    this.logFormat = process.env.LOG_FORMAT || 'text';
    this.levels = {
      error: 0,
      warn: 1,
      info: 2,
      debug: 3
    };
  }

  shouldLog(level) {
    return this.levels[level] <= this.levels[this.logLevel];
  }

  formatMessage(level, message, meta = {}) {
    const timestamp = new Date().toISOString();
    
    if (this.logFormat === 'json') {
      return JSON.stringify({
        timestamp,
        level: level.toUpperCase(),
        message,
        ...meta,
        service: 'nft-minting-backend'
      });
    }
    
    // Text format
    const metaStr = Object.keys(meta).length > 0 
      ? ` ${JSON.stringify(meta)}` 
      : '';
    return `[${timestamp}] [${level.toUpperCase()}] ${message}${metaStr}`;
  }

  error(message, error = null, meta = {}) {
    if (!this.shouldLog('error')) return;
    
    const errorMeta = error ? {
      error: {
        message: error.message,
        stack: error.stack,
        name: error.name,
        ...(error.code && { code: error.code })
      },
      ...meta
    } : meta;
    
    console.error(this.formatMessage('error', message, errorMeta));
  }

  warn(message, meta = {}) {
    if (!this.shouldLog('warn')) return;
    console.warn(this.formatMessage('warn', message, meta));
  }

  info(message, meta = {}) {
    if (!this.shouldLog('info')) return;
    console.log(this.formatMessage('info', message, meta));
  }

  debug(message, meta = {}) {
    if (!this.shouldLog('debug')) return;
    console.log(this.formatMessage('debug', message, meta));
  }

  // Request logging
  request(req, res, responseTime) {
    this.info('HTTP Request', {
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      responseTime: `${responseTime}ms`,
      ip: req.ip,
      userAgent: req.get('user-agent')
    });
  }
}

export const logger = new Logger();

