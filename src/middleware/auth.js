import jwt from 'jsonwebtoken';
import { logger } from '../utils/logger.js';

/**
 * Simple authentication middleware for dashboard
 * In production, use proper session management or OAuth
 */
export function authenticateDashboard(req, res, next) {
  // Check for token in header or query
  // Express headers are case-insensitive, but check both formats
  const token = req.headers['x-auth-token'] || req.headers['X-Auth-Token'] || req.query.token;

  if (!token) {
    logger.warn('Auth failed: No token found', { headers: Object.keys(req.headers) });
    return res.status(401).json({
      error: 'Authentication required',
      message: 'Please provide an authentication token'
    });
  }

  try {
    const secret = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
    const decoded = jwt.verify(token, secret);
    
    // Attach user info to request
    req.user = decoded;
    next();
  } catch (error) {
    logger.warn('Auth failed: Invalid token', { error: error.message });
    return res.status(401).json({
      error: 'Invalid token',
      message: 'Authentication token is invalid or expired'
    });
  }
}

/**
 * Generate JWT token for dashboard access
 * Call this endpoint once to get a token, then use it for all requests
 */
export function generateDashboardToken(req, res) {
  const { username, password } = req.body;
  const adminUsername = process.env.ADMIN_USERNAME || 'admin';
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

  // Simple credential check (use proper hashing in production)
  if (username === adminUsername && password === adminPassword) {
    const secret = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
    const token = jwt.sign(
      { username, role: 'admin' },
      secret,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      token,
      expiresIn: '24h'
    });
  } else {
    res.status(401).json({
      error: 'Invalid credentials'
    });
  }
}

