import express from 'express';
import {
  getAllApiKeys,
  createApiKey,
  updateApiKey,
  deleteApiKey
} from '../controllers/apiKeyController.js';
import { authenticateDashboard } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import rateLimit from 'express-rate-limit';

const router = express.Router();

// Rate limiter for API key routes
const apiKeyRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    error: 'Too many requests from this IP, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// All API key routes require dashboard authentication and rate limiting
router.use(apiKeyRateLimiter);
router.use(authenticateDashboard);

/**
 * GET /api/dashboard/api-keys
 * Get all API keys
 */
router.get('/', asyncHandler(getAllApiKeys));

/**
 * POST /api/dashboard/api-keys
 * Create new API key
 */
router.post('/', express.json(), asyncHandler(createApiKey));

/**
 * PUT /api/dashboard/api-keys/:id
 * Update API key
 */
router.put('/:id', express.json(), asyncHandler(updateApiKey));

/**
 * DELETE /api/dashboard/api-keys/:id
 * Delete API key
 */
router.delete('/:id', asyncHandler(deleteApiKey));

export default router;

