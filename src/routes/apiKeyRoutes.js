import express from 'express';
import {
  getAllApiKeys,
  createApiKey,
  updateApiKey,
  deleteApiKey
} from '../controllers/apiKeyController.js';
import { authenticateDashboard } from '../middleware/auth.js';

const router = express.Router();

// All API key routes require dashboard authentication
router.use(authenticateDashboard);

/**
 * GET /api/dashboard/api-keys
 * Get all API keys
 */
router.get('/', getAllApiKeys);

/**
 * POST /api/dashboard/api-keys
 * Create new API key
 */
router.post('/', express.json(), createApiKey);

/**
 * PUT /api/dashboard/api-keys/:id
 * Update API key
 */
router.put('/:id', express.json(), updateApiKey);

/**
 * DELETE /api/dashboard/api-keys/:id
 * Delete API key
 */
router.delete('/:id', deleteApiKey);

export default router;

