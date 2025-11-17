import pool from '../config/database.js';
import { ImageBank } from '../models/ImageBank.js';
import { manualMint } from './mintController.js';
import path from 'path';
import { logger } from '../utils/logger.js';

/**
 * Get dashboard statistics (using filesystem image bank)
 */
export async function getDashboardStats(req, res) {
  try {
    // Get all images from filesystem
    const allImages = await ImageBank.findAll();
    const totalImages = allImages.length;
    
    // Count by type
    const typeStats = {
      common: allImages.filter(img => img.image_type === 'common').length,
      rare: allImages.filter(img => img.image_type === 'rare').length,
      soulbound: allImages.filter(img => img.image_type === 'soulbound').length
    };

    res.json({
      totalImages,
      typeStats,
      totalWinners: 0,
      statusStats: {
        pending: 0,
        minting: 0,
        completed: 0,
        failed: 0
      }
    });
  } catch (error) {
    logger.error('Dashboard stats error', error);
    res.json({
      totalImages: 0,
      typeStats: { common: 0, rare: 0, soulbound: 0 },
      totalWinners: 0,
      statusStats: { pending: 0, minting: 0, completed: 0, failed: 0 }
    });
  }
}

/**
 * Get images from image bank
 */
export async function getImageBank(req, res) {
  try {
    const { type } = req.query;
    const filters = type ? { image_type: type } : {};
    const images = await ImageBank.findAll(filters);
    res.json({ data: images || [] });
  } catch (error) {
    logger.error('Get image bank error', error);
    // Return empty array instead of error if database fails
    res.json({ data: [] });
  }
}

/**
 * Add image to image bank (file upload)
 */
export async function addImageToBank(req, res) {
  try {
    const { image_name, image_type, description } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'No image file uploaded'
      });
    }

    if (!image_name || !image_type) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Missing required fields: image_name, image_type'
      });
    }

    if (!['common', 'rare', 'soulbound'].includes(image_type)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid image_type. Must be: common, rare, or soulbound'
      });
    }

    try {
      const image = await ImageBank.create({
        image_name,
        image_type,
        description: description || null,
        metadata: null,
        filename: file.filename
      });

      res.status(201).json(image);
    } catch (error) {
      logger.error('Add image error', error);
      res.status(500).json({
        error: 'Internal server error',
        message: error.message || 'Failed to add image'
      });
    }
  } catch (error) {
    logger.error('Add image error', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message || 'Failed to add image'
    });
  }
}

/**
 * Manual mint from dashboard
 */
export async function dashboardManualMint(req, res) {
  // Reuse the manualMint controller
  return manualMint(req, res);
}
