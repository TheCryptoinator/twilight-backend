import { create } from 'ipfs-http-client';
import dotenv from 'dotenv';
import { logger } from '../utils/logger.js';
import { retryWithBackoff } from '../utils/retry.js';

dotenv.config();

/**
 * IPFS Service for storing NFT metadata and images
 * Using IPFS HTTP client
 */
export class IPFSService {
  constructor() {
    // Initialize IPFS client
    // Default to public IPFS gateway, or use custom node
    const ipfsUrl = process.env.IPFS_URL || 'https://ipfs.infura.io:5001/api/v0';
    const ipfsProjectId = process.env.IPFS_PROJECT_ID;
    const ipfsSecret = process.env.IPFS_SECRET;

    if (ipfsProjectId && ipfsSecret) {
      // Use Infura or Pinata with authentication
      this.ipfs = create({
        host: 'ipfs.infura.io',
        port: 5001,
        protocol: 'https',
        headers: {
          authorization: `Basic ${Buffer.from(`${ipfsProjectId}:${ipfsSecret}`).toString('base64')}`
        }
      });
    } else {
      // Use public IPFS gateway (for development)
      this.ipfs = create({
        host: 'ipfs.infura.io',
        port: 5001,
        protocol: 'https'
      });
    }

    this.gatewayUrl = process.env.IPFS_GATEWAY_URL || 'https://ipfs.io/ipfs/';
  }

  /**
   * Upload image to IPFS
   * Supports both file paths and URLs
   */
  async uploadImage(imagePathOrUrl) {
    try {
      let imageBuffer;

      // Check if it's a file path (starts with /images/ or contains storage/)
      if (imagePathOrUrl.startsWith('/images/') || imagePathOrUrl.includes('storage/')) {
        // It's a file path - read from filesystem
        const fs = await import('fs/promises');
        const path = await import('path');
        const { fileURLToPath } = await import('url');
        
        // Resolve the file path
        let filePath = imagePathOrUrl;
        if (imagePathOrUrl.startsWith('/images/')) {
          // Convert /images/common/filename.jpg to storage/images/common/filename.jpg
          const __filename = fileURLToPath(import.meta.url);
          const __dirname = path.dirname(__filename);
          const relativePath = imagePathOrUrl.replace('/images/', '');
          filePath = path.join(__dirname, '../../storage/images', relativePath);
        }
        
        imageBuffer = await fs.readFile(filePath);
      } else {
        // It's a URL - fetch it
        const response = await fetch(imagePathOrUrl);
        if (!response.ok) {
          throw new Error(`Failed to fetch image: ${response.statusText}`);
        }
        imageBuffer = Buffer.from(await response.arrayBuffer());
      }
      
      // Add to IPFS with retry logic
      const result = await retryWithBackoff(
        () => this.ipfs.add(imageBuffer, {
          pin: true,
          cidVersion: 1
        }),
        'IPFS image upload'
      );

      const ipfsHash = result.cid.toString();
      const ipfsUrl = `${this.gatewayUrl}${ipfsHash}`;

      logger.info('Image uploaded to IPFS', { ipfsHash, ipfsUrl });

      return {
        success: true,
        ipfsHash,
        ipfsUrl
      };
    } catch (error) {
      logger.error('IPFS image upload error', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Upload metadata JSON to IPFS
   */
  async uploadMetadata(metadata) {
    try {
      const metadataJson = JSON.stringify(metadata);
      const metadataBuffer = Buffer.from(metadataJson);

      // Add to IPFS with retry logic
      const result = await retryWithBackoff(
        () => this.ipfs.add(metadataBuffer, {
          pin: true,
          cidVersion: 1
        }),
        'IPFS metadata upload'
      );

      const ipfsHash = result.cid.toString();
      const ipfsUrl = `${this.gatewayUrl}${ipfsHash}`;

      logger.info('Metadata uploaded to IPFS', { ipfsHash, ipfsUrl });

      return {
        success: true,
        ipfsHash,
        ipfsUrl
      };
    } catch (error) {
      logger.error('IPFS metadata upload error', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Create and upload NFT metadata
   */
  async createAndUploadMetadata(nftData) {
    const metadata = {
      name: nftData.name,
      description: nftData.description || `NFT #${nftData.nft_id}`,
      image: nftData.imageUrl,
      external_url: nftData.externalUrl,
      attributes: nftData.attributes || [],
      properties: {
        type: nftData.nft_type,
        nft_id: nftData.nft_id,
        created_at: new Date().toISOString()
      }
    };

    return await this.uploadMetadata(metadata);
  }

  /**
   * Get IPFS URL from hash
   */
  getIPFSUrl(ipfsHash) {
    return `${this.gatewayUrl}${ipfsHash}`;
  }

  /**
   * Upload structured JSON data to IPFS
   * Useful for storing configuration, metadata indexes, etc.
   */
  async uploadJSON(data) {
    try {
      const jsonString = JSON.stringify(data);
      const jsonBuffer = Buffer.from(jsonString);

      // Add to IPFS with retry logic
      const result = await retryWithBackoff(
        () => this.ipfs.add(jsonBuffer, {
          pin: true,
          cidVersion: 1
        }),
        'IPFS JSON upload'
      );

      const ipfsHash = result.cid.toString();
      const ipfsUrl = `${this.gatewayUrl}${ipfsHash}`;

      logger.info('JSON data uploaded to IPFS', { ipfsHash, ipfsUrl });

      return {
        success: true,
        ipfsHash,
        ipfsUrl
      };
    } catch (error) {
      logger.error('IPFS JSON upload error', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Retrieve JSON data from IPFS
   * Fetches and parses JSON from IPFS hash
   */
  async getJSON(ipfsHash) {
    try {
      // Use IPFS gateway to fetch the content
      const url = `${this.gatewayUrl}${ipfsHash}`;
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch from IPFS: ${response.statusText}`);
      }

      const jsonData = await response.json();
      return {
        success: true,
        data: jsonData
      };
    } catch (error) {
      logger.error('IPFS JSON retrieval error', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

// Singleton instance
let ipfsServiceInstance = null;

export function getIPFSService() {
  if (!ipfsServiceInstance) {
    ipfsServiceInstance = new IPFSService();
  }
  return ipfsServiceInstance;
}

