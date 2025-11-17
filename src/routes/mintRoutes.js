import express from 'express';
import { mintWebhook, manualMint, getMintStatus } from '../controllers/mintController.js';
import { mintRateLimiter } from '../middleware/rateLimiter.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

/**
 * POST /api/mint/webhook
 * Webhook endpoint for external app to trigger NFT minting
 */
router.post('/webhook', mintRateLimiter, asyncHandler(mintWebhook));

/**
 * POST /api/mint/manual
 * Manual mint endpoint (from dashboard)
 */
router.post('/manual', mintRateLimiter, asyncHandler(manualMint));

/**
 * GET /api/mint/status/:winner_id
 * Get minting status by winner_id
 */
router.get('/status/:winner_id', asyncHandler(getMintStatus));

export default router;
