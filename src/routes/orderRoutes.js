import express from 'express';
import { orderNFT } from '../controllers/orderController.js';
import { authenticateApiKey } from '../middleware/apiKeyAuth.js';
import { mintRateLimiter } from '../middleware/rateLimiter.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

/**
 * POST /api/order
 * Order NFT endpoint for external apps (requires API key)
 */
router.post('/', 
  express.json({ limit: '10mb' }),
  authenticateApiKey, 
  mintRateLimiter, 
  asyncHandler(orderNFT)
);

export default router;

