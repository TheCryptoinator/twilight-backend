import { Winner } from '../models/Winner.js';
import { ImageBank } from '../models/ImageBank.js';
import { getBlockchainService } from '../services/blockchain.js';
import { getIPFSService } from '../services/ipfs.js';
import { validateWalletAddress } from '../middleware/security.js';
import { logger } from '../utils/logger.js';

/**
 * Webhook endpoint - Receive NFT order from external app
 * POST /api/mint/webhook
 */
export async function mintWebhook(req, res) {
  try {
    const { user_email, user_name, wallet_address, nft_type, image_id } = req.body;

    // Validate required fields
    if (!user_email || !wallet_address || !nft_type) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Missing required fields: user_email, wallet_address, nft_type'
      });
    }

    // Validate wallet address
    if (!validateWalletAddress(wallet_address)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid wallet address format'
      });
    }

    // Validate NFT type
    if (!['common', 'rare', 'soulbound'].includes(nft_type)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid nft_type. Must be: common, rare, or soulbound'
      });
    }

    // Get image from image bank (if image_id provided, otherwise get random of type)
    let imageBankItem;
    if (image_id) {
      imageBankItem = await ImageBank.findById(image_id);
      if (!imageBankItem) {
        return res.status(404).json({
          error: 'Not Found',
          message: 'Image not found in image bank'
        });
      }
    } else {
      // Get random image of the specified type
      const images = await ImageBank.findByType(nft_type);
      if (images.length === 0) {
        return res.status(404).json({
          error: 'Not Found',
          message: `No images found for type: ${nft_type}`
        });
      }
      imageBankItem = images[Math.floor(Math.random() * images.length)];
    }

    // Create winner record
    // Note: image_bank_id is set to null because ImageBank uses filesystem storage,
    // not database storage. The image metadata is stored in the filesystem.
    const winner = await Winner.create({
      user_email,
      user_name,
      wallet_address,
      image_bank_id: null, // Filesystem-based images don't have DB IDs
      nft_type
    });

    // Process minting asynchronously
    processMintAsync(winner, imageBankItem, req.io);

    // Return immediate response
    res.status(202).json({
      status: 'minting_started',
      winner_id: winner.id,
      nft_type: winner.nft_type
    });
  } catch (error) {
    logger.error('Mint webhook error', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
}

/**
 * Manual mint endpoint (from dashboard)
 * POST /api/mint/manual
 */
export async function manualMint(req, res) {
  try {
    const { wallet_address, nft_type, image_id } = req.body;

    if (!wallet_address || !nft_type || !image_id) {
      return res.status(400).json({
        error: 'Missing required fields: wallet_address, nft_type, image_id'
      });
    }

    if (!validateWalletAddress(wallet_address)) {
      return res.status(400).json({
        error: 'Invalid wallet address format'
      });
    }

    // Get image from image bank
      const imageBankItem = await ImageBank.findById(image_id);
      if (!imageBankItem) {
        return res.status(404).json({
          error: 'Not Found',
          message: 'Image not found in image bank'
        });
      }

    // For manual mint, we don't need database - process directly
    // Create a minimal winner object for processing
    const winner = {
      id: `manual_${Date.now()}`,
      user_email: `manual_${Date.now()}@manual.local`,
      user_name: 'Manual Mint',
      wallet_address,
      image_bank_id: null, // Filesystem-based images don't have DB IDs
      nft_type
    };

    // Process minting asynchronously (without database tracking)
    processMintAsyncManual(winner, imageBankItem, req.io).catch(err => {
      logger.error('Manual mint processing error', err);
    });

    res.status(202).json({
      status: 'minting_started',
      message: 'Minting process started. This may take a few moments.',
      wallet_address,
      nft_type
    });
  } catch (error) {
    logger.error('Manual mint error', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
}

/**
 * Get mint status
 * GET /api/mint/status/:winner_id
 */
export async function getMintStatus(req, res) {
  try {
    const { winner_id } = req.params;

    const winner = await Winner.findById(winner_id);

    if (!winner) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Winner not found'
      });
    }

    res.json({
      status: winner.status,
      winner_id: winner.id,
      nft_id: winner.nft_id,
      transaction_hash: winner.transaction_hash,
      ipfs_metadata_url: winner.ipfs_metadata_url,
      blockdag_explorer_url: winner.blockdag_explorer_url,
      error_message: winner.error_message
    });
  } catch (error) {
    logger.error('Get mint status error', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
}

/**
 * Asynchronously process NFT minting (manual - no database)
 */
async function processMintAsyncManual(winner, imageBankItem, io) {
  try {
    logger.info('Starting manual mint', { wallet_address: winner.wallet_address });

    // Upload image to IPFS (optional - use local URL if IPFS fails)
    const ipfsService = getIPFSService();
    logger.info('Uploading image to IPFS', { image_url: imageBankItem.image_url });
    
    let imageUrl;
    const imageUpload = await ipfsService.uploadImage(imageBankItem.image_url);
    if (imageUpload.success) {
      imageUrl = imageUpload.ipfsUrl;
      logger.info('Image uploaded to IPFS', { ipfsUrl: imageUrl });
    } else {
      // IPFS failed - use local image URL as fallback
      logger.warn('IPFS image upload failed, using local URL', { error: imageUpload.error });
      const baseUrl = process.env.BACKEND_URL || process.env.API_BASE_URL || 'http://localhost:3000';
      imageUrl = `${baseUrl}${imageBankItem.image_url}`;
    }

    // Create metadata
    const metadata = {
      name: imageBankItem.image_name || `NFT #${winner.id}`,
      description: imageBankItem.description || `A ${winner.nft_type} NFT`,
      image: imageUrl,
      attributes: [
        {
          trait_type: 'Type',
          value: winner.nft_type
        },
        {
          trait_type: 'Image Name',
          value: imageBankItem.image_name
        }
      ]
    };

    // Upload metadata to IPFS (optional - use local URL if IPFS fails)
    logger.info('Uploading metadata to IPFS');
    let metadataUrl;
    
    const metadataUpload = await ipfsService.uploadMetadata(metadata);
    if (metadataUpload.success) {
      metadataUrl = metadataUpload.ipfsUrl;
      logger.info('Metadata uploaded to IPFS', { ipfsUrl: metadataUrl });
    } else {
      // IPFS failed - use local metadata URL as fallback
      logger.warn('IPFS metadata upload failed, using local URL', { error: metadataUpload.error });
      const baseUrl = process.env.BACKEND_URL || process.env.API_BASE_URL || 'http://localhost:3000';
      metadataUrl = `${baseUrl}/api/nfts/metadata/${winner.id}`;
    }

    // Mint NFT via blockchain
    const blockchainService = getBlockchainService();
    const nftTypeMap = {
      'common': 2,
      'rare': 1,
      'soulbound': 0
    };

    logger.info('Minting NFT on blockchain', { wallet_address: winner.wallet_address, nft_type: winner.nft_type });
    const mintResult = await blockchainService.mintNFT(
      winner.wallet_address,
      metadataUrl,
      nftTypeMap[winner.nft_type]
    );

    if (mintResult.success) {
      // Generate BlockDAG explorer URL
      const explorerUrl = `${process.env.BLOCKDAG_EXPLORER_URL || 'https://awakening.bdagscan.com'}/tx/${mintResult.transactionId}`;

      logger.info('NFT minted successfully', {
        nftId: mintResult.nftId,
        transactionId: mintResult.transactionId,
        explorerUrl
      });

      // Emit WebSocket event
      if (io) {
        io.emit('mintComplete', {
          wallet_address: winner.wallet_address,
          nft_id: mintResult.nftId,
          tx_hash: mintResult.transactionId,
          explorer_url: explorerUrl
        });
      }
    } else {
      logger.error('Minting failed', { error: mintResult.error, wallet_address: winner.wallet_address });
      
      // Emit WebSocket event
      if (io) {
        io.emit('mintFailed', {
          wallet_address: winner.wallet_address,
          error: mintResult.error
        });
      }
      throw new Error(mintResult.error);
    }
  } catch (error) {
    logger.error('Manual mint processing error', error);
    
    // Emit WebSocket event
    if (io) {
      io.emit('mintFailed', {
        wallet_address: winner.wallet_address,
        error: error.message
      });
    }
  }
}

/**
 * Asynchronously process NFT minting (with database tracking)
 */
async function processMintAsync(winner, imageBankItem, io) {
  try {
    // Update status to minting
    await Winner.update(winner.id, { status: 'minting' });

    // Upload image to IPFS (optional - use local URL if IPFS fails)
    const ipfsService = getIPFSService();
    // image_url is now like /images/common/filename.jpg
    let imageUrl;
    let ipfsHash = null;
    
    const imageUpload = await ipfsService.uploadImage(imageBankItem.image_url);
    if (imageUpload.success) {
      imageUrl = imageUpload.ipfsUrl;
      ipfsHash = imageUpload.ipfsHash;
      logger.info('Image uploaded to IPFS', { ipfsUrl: imageUrl });
    } else {
      // IPFS failed - use local image URL as fallback
      logger.warn('IPFS image upload failed, using local URL', { error: imageUpload.error });
      // Construct local URL - assuming backend serves images at /images/
      const baseUrl = process.env.BACKEND_URL || process.env.API_BASE_URL || 'http://localhost:3000';
      imageUrl = `${baseUrl}${imageBankItem.image_url}`;
    }

    // Create metadata
    const metadata = {
      name: imageBankItem.image_name || `NFT #${winner.id}`,
      description: imageBankItem.description || `A ${winner.nft_type} NFT`,
      image: imageUrl,
      attributes: [
        {
          trait_type: 'Type',
          value: winner.nft_type
        },
        {
          trait_type: 'Image Name',
          value: imageBankItem.image_name
        }
      ]
    };

    // Upload metadata to IPFS (optional - use local URL if IPFS fails)
    let metadataUrl;
    let metadataIpfsHash = null;
    
    const metadataUpload = await ipfsService.uploadMetadata(metadata);
    if (metadataUpload.success) {
      metadataUrl = metadataUpload.ipfsUrl;
      metadataIpfsHash = metadataUpload.ipfsHash;
      logger.info('Metadata uploaded to IPFS', { ipfsUrl: metadataUrl });
    } else {
      // IPFS failed - use local metadata URL as fallback
      logger.warn('IPFS metadata upload failed, using local URL', { error: metadataUpload.error });
      const baseUrl = process.env.BACKEND_URL || process.env.API_BASE_URL || 'http://localhost:3000';
      metadataUrl = `${baseUrl}/api/nfts/metadata/${winner.id}`;
    }

    // Mint NFT via blockchain
    const blockchainService = getBlockchainService();
    const nftTypeMap = {
      'common': 2,
      'rare': 1,
      'soulbound': 0
    };

    const mintResult = await blockchainService.mintNFT(
      winner.wallet_address,
      metadataUpload.ipfsUrl,
      nftTypeMap[winner.nft_type]
    );

    if (mintResult.success) {
      // Generate BlockDAG explorer URL
      const explorerUrl = `${process.env.BLOCKDAG_EXPLORER_URL || 'https://awakening.bdagscan.com'}/tx/${mintResult.transactionId}`;

      // Update winner record
      await Winner.update(winner.id, {
        status: 'completed',
        nft_id: mintResult.nftId,
        transaction_hash: mintResult.transactionId,
        ipfs_hash: metadataIpfsHash,
        ipfs_metadata_url: metadataUrl,
        blockdag_explorer_url: explorerUrl
      });

      // Emit WebSocket event
      if (io) {
        io.emit('mintComplete', {
          winner_id: winner.id,
          nft_id: mintResult.nftId,
          tx_hash: mintResult.transactionId
        });
      }
    } else {
      // Update winner record with error
      await Winner.update(winner.id, {
        status: 'failed',
        error_message: mintResult.error
      });

      // Emit WebSocket event
      if (io) {
        io.emit('mintFailed', {
          winner_id: winner.id,
          error: mintResult.error
        });
      }
    }
  } catch (error) {
    logger.error('Async mint processing error', error);
    
    // Update winner record with error
    await Winner.update(winner.id, {
      status: 'failed',
      error_message: error.message
    });

    // Emit WebSocket event
    if (io) {
      io.emit('mintFailed', {
        winner_id: winner.id,
        error: error.message
      });
    }
  }
}
