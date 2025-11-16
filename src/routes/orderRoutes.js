import express from 'express';
import { orderNFT } from '../controllers/orderController.js';
import { authenticateApiKey } from '../middleware/apiKeyAuth.js';
import { mintRateLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

/**
 * POST /api/order
 * Order NFT endpoint for external apps (requires API key)
 */
router.post('/', 
  authenticateApiKey, 
  mintRateLimiter, 
  express.json({ limit: '10mb' }), 
  orderNFT
);

export default router;

