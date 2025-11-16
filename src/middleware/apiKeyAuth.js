import { ApiKey } from '../models/ApiKey.js';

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
    const clientIp = req.ip || req.connection.remoteAddress || req.headers['x-forwarded-for']?.split(',')[0];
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
    console.error('API key authentication error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Authentication failed'
    });
  }
}

