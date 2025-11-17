import express from 'express';
import { 
  getDashboardStats, 
  getImageBank, 
  addImageToBank,
  dashboardManualMint
} from '../controllers/dashboardController.js';
import { authenticateDashboard } from '../middleware/auth.js';
import { uploadImage } from '../middleware/upload.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

// All dashboard routes require authentication
router.use(authenticateDashboard);

/**
 * GET /api/dashboard/stats
 * Get dashboard statistics
 */
router.get('/stats', asyncHandler(getDashboardStats));

/**
 * GET /api/dashboard/images
 * Get images from image bank
 * Query params: type (common, rare, soulbound)
 */
router.get('/images', asyncHandler(getImageBank));

/**
 * POST /api/dashboard/images
 * Add image to image bank (file upload)
 */
router.post('/images', uploadImage.single('image'), asyncHandler(addImageToBank));

/**
 * POST /api/dashboard/mint
 * Manual mint from dashboard
 */
router.post('/mint', express.json(), asyncHandler(dashboardManualMint));

export default router;

