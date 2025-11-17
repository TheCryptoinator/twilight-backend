import { ApiKey } from '../models/ApiKey.js';
import { logger } from '../utils/logger.js';

/**
 * Middleware to authenticate API key requests
 * Expects X-API-Key and X-API-Secret headers
 */
export async function authenticateApiKey(req, res, next) {
  try {
    const apiKey = req.headers['x-api-key'] || req.headers['x-apikey'];
    const apiSecret = req.headers['x-api-secret'] || req.headers['x-apisecret'];

    if (!apiKey || !apiSecret) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Missing API key or secret. Provide X-API-Key and X-API-Secret headers.'
      });
    }

    // Verify API key
    const keyRecord = await ApiKey.verify(apiKey, apiSecret);
    if (!keyRecord) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Invalid API key or secret'
      });
    }

    // Check IP restrictions
    // Properly extract IP address, handling proxies
    const forwardedFor = req.headers['x-forwarded-for'];
    const realIp = req.headers['x-real-ip'];
    const clientIp = req.ip || 
                     (forwardedFor ? forwardedFor.split(',')[0].trim() : null) ||
                     realIp ||
                     req.connection?.remoteAddress ||
                     req.socket?.remoteAddress;
    
    if (!clientIp) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Unable to determine client IP address'
      });
    }
    
    if (!ApiKey.isIpAllowed(keyRecord, clientIp)) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'IP address not allowed for this API key'
      });
    }

    // Attach key record to request
    req.apiKey = keyRecord;
    next();
  } catch (error) {
    logger.error('API key authentication error', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Authentication failed'
    });
  }
}

