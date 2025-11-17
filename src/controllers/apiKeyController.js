import { ApiKey } from '../models/ApiKey.js';
import { logger } from '../utils/logger.js';

/**
 * Get all API keys (dashboard)
 */
export async function getAllApiKeys(req, res) {
  try {
    const keys = await ApiKey.findAll();
    // Don't expose secrets, only show masked version
    const safeKeys = keys.map(key => ({
      ...key,
      api_key: key.api_key.substring(0, 12) + '...' + key.api_key.substring(key.api_key.length - 4),
      api_secret: null // Never return secrets
    }));

    res.json({ apiKeys: safeKeys });
  } catch (error) {
    logger.error('Get API keys error', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
}

/**
 * Create new API key (dashboard)
 */
export async function createApiKey(req, res) {
  try {
    const { keyName, rateLimitPerMinute = 60, allowedIps } = req.body;
    const createdBy = req.user?.username || 'admin';

    if (!keyName) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Missing required field: keyName'
      });
    }

    const keyData = await ApiKey.create({
      keyName,
      createdBy,
      rateLimitPerMinute: parseInt(rateLimitPerMinute) || 60,
      allowedIps: allowedIps && Array.isArray(allowedIps) ? allowedIps : null
    });

    res.status(201).json({
      message: 'API key created successfully',
      apiKey: {
        id: keyData.id,
        keyName: keyData.key_name,
        apiKey: keyData.api_key,
        apiSecret: keyData.apiSecret, // Only returned once on creation
        rateLimitPerMinute: keyData.rate_limit_per_minute,
        allowedIps: keyData.allowed_ips,
        createdAt: keyData.created_at
      },
      warning: 'Save the API secret now - it will not be shown again!'
    });
  } catch (error) {
    logger.error('Create API key error', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
}

/**
 * Update API key (dashboard)
 */
export async function updateApiKey(req, res) {
  try {
    const { id } = req.params;
    const updates = req.body;

    const updated = await ApiKey.update(id, updates);
    res.json({
      message: 'API key updated successfully',
      apiKey: {
        ...updated,
        api_key: updated.api_key.substring(0, 12) + '...' + updated.api_key.substring(updated.api_key.length - 4),
        api_secret: null
      }
    });
  } catch (error) {
    logger.error('Update API key error', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
}

/**
 * Delete API key (dashboard)
 */
export async function deleteApiKey(req, res) {
  try {
    const { id } = req.params;
    const deleted = await ApiKey.delete(id);

    if (!deleted) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'API key not found'
      });
    }

    res.json({
      message: 'API key deleted successfully'
    });
  } catch (error) {
    logger.error('Delete API key error', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
}

