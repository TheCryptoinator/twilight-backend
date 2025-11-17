import { ethers } from 'ethers';
import dotenv from 'dotenv';
import { logger } from '../utils/logger.js';
import { retryWithBackoff } from '../utils/retry.js';

dotenv.config();

/**
 * BlockDAG Smart Contract Integration Service
 * Handles NFT minting via smart contract interactions
 */
export class BlockchainService {
  constructor() {
    // Use BlockDAG Awakening Testnet by default
    this.provider = new ethers.JsonRpcProvider(
      process.env.BLOCKDAG_RPC_URL || process.env.BLOCKDAG_AWAKENING_RPC_URL || 'https://rpc.awakening.bdagscan.com'
    );
    
    this.wallet = new ethers.Wallet(
      process.env.PRIVATE_KEY,
      this.provider
    );

    this.contractAddress = process.env.SMART_CONTRACT_ADDRESS;
    
    // NFT Contract ABI - matches NFTBank.sol contract
    this.contractABI = [
      "function mintNFT(address to, string memory tokenURI, uint256 nftType) public payable returns (uint256)",
      "function getNFTType(uint256 tokenId) public view returns (uint256)",
      "function hasSoulbound(address account) public view returns (bool)",
      "function totalSupply() public view returns (uint256)",
      "function tokenURI(uint256 tokenId) public view returns (string memory)",
      "function ownerOf(uint256 tokenId) public view returns (address)",
      "event NFTMinted(uint256 indexed nft_id, address indexed owner_address, string metadata, uint8 nftType)",
      "event MintFailed(string reason, address indexed owner_address, uint8 nftType)"
    ];

    this.contract = new ethers.Contract(
      this.contractAddress,
      this.contractABI,
      this.wallet
    );
  }

  /**
   * Map prize type to NFT type enum
   */
  getNFTType(prizeType) {
    const typeMap = {
      'soulbound': 0,
      'rare': 1,
      'common': 2
    };
    return typeMap[prizeType] || 2; // Default to common
  }

  /**
   * Mint NFT to recipient address
   */
  async mintNFT(recipientAddress, metadataURI, prizeType) {
    try {
      const nftType = this.getNFTType(prizeType);
      
      logger.info('Initiating NFT mint', {
        recipient: recipientAddress,
        nftType,
        metadataURI: metadataURI.substring(0, 50) + '...'
      });
      
      // Call smart contract mint function with retry logic
      const tx = await retryWithBackoff(
        () => this.contract.mintNFT(
          recipientAddress,
          metadataURI,
          nftType,
          { gasLimit: 500000 } // Adjust based on contract requirements
        ),
        'Blockchain mint transaction'
      );

      logger.info('Transaction sent, waiting for confirmation', {
        txHash: tx.hash
      });

      // Wait for transaction confirmation with retry
      const receipt = await retryWithBackoff(
        () => tx.wait(),
        'Transaction confirmation'
      );
      
      // Extract NFT ID from transaction receipt
      const nftId = await this.extractNFTIdFromReceipt(receipt);

      logger.info('NFT minted successfully', {
        nftId: nftId.toString(),
        txHash: receipt.hash,
        blockNumber: receipt.blockNumber
      });

      return {
        success: true,
        transactionId: receipt.hash,
        nftId: nftId.toString(),
        blockNumber: receipt.blockNumber
      };
    } catch (error) {
      logger.error('Minting error', error, {
        recipient: recipientAddress,
        prizeType
      });
      return {
        success: false,
        error: error.message || 'Unknown minting error',
        code: error.code
      };
    }
  }

  /**
   * Extract NFT ID from transaction receipt
   * Parses NFTMinted event from transaction logs
   */
  async extractNFTIdFromReceipt(receipt) {
    // Look for NFTMinted event in receipt
    for (const log of receipt.logs) {
      try {
        const parsed = this.contract.interface.parseLog(log);
        if (parsed && parsed.name === 'NFTMinted') {
          // NFTMinted(uint256 indexed nft_id, address indexed owner_address, string metadata, uint8 nftType)
          return parsed.args.nft_id;
        }
      } catch (error) {
        // Not our event, continue
        continue;
      }
    }

    // Fallback: get total supply (last minted token ID)
    try {
      const totalSupply = await this.contract.totalSupply();
      return totalSupply;
    } catch (error) {
      throw new Error('Could not extract NFT ID from transaction: ' + error.message);
    }
  }

  /**
   * Get transaction status
   */
  async getTransactionStatus(txHash) {
    try {
      const receipt = await this.provider.getTransactionReceipt(txHash);
      
      if (!receipt) {
        return { status: 'pending' };
      }

      return {
        status: receipt.status === 1 ? 'confirmed' : 'failed',
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString()
      };
    } catch (error) {
      return {
        status: 'error',
        error: error.message
      };
    }
  }

  /**
   * Validate contract address
   */
  static validateContractAddress(address) {
    return ethers.isAddress(address);
  }
}

// Singleton instance
let blockchainServiceInstance = null;

export function getBlockchainService() {
  if (!blockchainServiceInstance) {
    blockchainServiceInstance = new BlockchainService();
  }
  return blockchainServiceInstance;
}

