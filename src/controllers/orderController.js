import { Winner } from '../models/Winner.js';
import { ImageBank } from '../models/ImageBank.js';
import { getBlockchainService } from '../services/blockchain.js';
import { getIPFSService } from '../services/ipfs.js';
import { validateWalletAddress } from '../middleware/security.js';
import { logger } from '../utils/logger.js';

/**
 * Order NFT endpoint - For external apps using API keys
 * POST /api/order
 */
export async function orderNFT(req, res) {
  try {
    const { 
      user_email, 
      user_name, 
      wallet_address, 
      nft_type, 
      image_id,
      order_id, // Optional: external app's order ID
      metadata // Optional: additional metadata
    } = req.body;

    // Validate required fields
    if (!user_email || !wallet_address || !nft_type) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Missing required fields',
        required: ['user_email', 'wallet_address', 'nft_type'],
        received: Object.keys(req.body)
      });
    }

    // Validate wallet address
    if (!validateWalletAddress(wallet_address)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid wallet address format',
        wallet_address
      });
    }

    // Validate NFT type
    if (!['common', 'rare', 'soulbound'].includes(nft_type)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid nft_type',
        valid_types: ['common', 'rare', 'soulbound'],
        received: nft_type
      });
    }

    // Get image from image bank
    let imageBankItem;
    if (image_id) {
      imageBankItem = await ImageBank.findById(image_id);
      if (!imageBankItem) {
        return res.status(404).json({
          error: 'Not Found',
          message: 'Image not found',
          image_id
        });
      }
    } else {
      // Get random image of the specified type
      const images = await ImageBank.findByType(nft_type);
      if (images.length === 0) {
        return res.status(404).json({
          error: 'Not Found',
          message: `No images available for type: ${nft_type}`,
          suggestion: 'Add images to the image bank first'
        });
      }
      imageBankItem = images[Math.floor(Math.random() * images.length)];
    }

    // Create winner record
    // Note: image_bank_id is set to null because ImageBank uses filesystem storage,
    // not database storage. The image metadata is stored in the filesystem.
    const winner = await Winner.create({
      user_email,
      user_name: user_name || user_email.split('@')[0],
      wallet_address,
      image_bank_id: null, // Filesystem-based images don't have DB IDs
      nft_type
    });

    // Process minting asynchronously
    const io = req.app.get('io');
    processMintAsync(winner, imageBankItem, io).catch(err => {
      logger.error('Order processing error', err);
    });

    // Return order confirmation
    res.status(202).json({
      success: true,
      message: 'NFT order received and processing',
      order: {
        order_id: order_id || winner.id,
        winner_id: winner.id,
        user_email,
        wallet_address,
        nft_type,
        image_id: imageBankItem.id,
        image_name: imageBankItem.image_name,
        status: 'pending',
        estimated_time: '30-60 seconds'
      },
      status_endpoint: `/api/mint/status/${winner.id}`
    });
  } catch (error) {
    logger.error('Order NFT error', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
}

/**
 * Process minting asynchronously (with database tracking)
 */
async function processMintAsync(winner, imageBankItem, io) {
  try {
    // Update status to minting
    await Winner.update(winner.id, { status: 'minting' });

    // Upload image to IPFS (optional - use local URL if IPFS fails)
    const ipfsService = getIPFSService();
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
      metadataUrl,
      nftTypeMap[winner.nft_type]
    );

    if (mintResult.success) {
      await Winner.update(winner.id, {
        status: 'completed',
        nft_id: mintResult.nftId,
        transaction_hash: mintResult.transactionId,
        ipfs_hash: metadataIpfsHash,
        ipfs_metadata_url: metadataUrl,
        blockdag_explorer_url: `${process.env.BLOCKDAG_EXPLORER_URL || 'https://awakening.bdagscan.com'}/token/${process.env.SMART_CONTRACT_ADDRESS}/${mintResult.nftId}`
      });

      // Emit WebSocket event
      if (io) {
        io.emit('mint_completed', {
          winner_id: winner.id,
          nft_id: mintResult.nftId,
          transaction_hash: mintResult.transactionId
        });
      }
    } else {
      throw new Error(mintResult.error || 'Minting failed');
    }
  } catch (error) {
    logger.error('Mint processing error', error);
    await Winner.update(winner.id, {
      status: 'failed',
      error_message: error.message
    });

    if (io) {
      io.emit('mint_failed', {
        winner_id: winner.id,
        error: error.message
      });
    }
  }
}

