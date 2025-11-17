import { jest } from '@jest/globals';
import { BlockchainService } from '../../src/services/blockchain.js';
import { ethers } from 'ethers';

jest.mock('ethers');
jest.mock('../../src/utils/retry.js', () => ({
  retryWithBackoff: jest.fn((fn) => fn()),
}));

jest.mock('../../src/utils/logger.js', () => ({
  logger: {
    info: jest.fn(),
    error: jest.fn(),
  },
}));

describe('Blockchain Service', () => {
  let blockchainService;
  let mockContract;
  let mockProvider;
  let mockWallet;

  beforeEach(() => {
    mockContract = {
      mintNFT: jest.fn(),
      totalSupply: jest.fn(),
      ownerOf: jest.fn(),
      tokenURI: jest.fn(),
      getNFTType: jest.fn(),
      interface: {
        parseLog: jest.fn(),
      },
    };

    mockProvider = {
      getTransactionReceipt: jest.fn(),
    };

    mockWallet = {
      address: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
    };

    ethers.JsonRpcProvider = jest.fn().mockReturnValue(mockProvider);
    ethers.Wallet = jest.fn().mockReturnValue(mockWallet);
    ethers.Contract = jest.fn().mockReturnValue(mockContract);

    blockchainService = new BlockchainService();
    jest.clearAllMocks();
  });

  describe('getNFTType', () => {
    it('should map soulbound to 0', () => {
      expect(blockchainService.getNFTType('soulbound')).toBe(0);
    });

    it('should map rare to 1', () => {
      expect(blockchainService.getNFTType('rare')).toBe(1);
    });

    it('should map common to 2', () => {
      expect(blockchainService.getNFTType('common')).toBe(2);
    });

    it('should default to common for unknown types', () => {
      expect(blockchainService.getNFTType('unknown')).toBe(2);
    });
  });

  describe('mintNFT', () => {
    it('should mint NFT successfully', async () => {
      const mockTx = {
        hash: '0xTxHash123',
        wait: jest.fn().mockResolvedValue({
          hash: '0xTxHash123',
          blockNumber: 12345,
          logs: [],
        }),
      };

      mockContract.mintNFT.mockResolvedValue(mockTx);
      mockContract.totalSupply.mockResolvedValue(1n);

      const result = await blockchainService.mintNFT(
        '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
        'ipfs://QmTest',
        'rare'
      );

      expect(result.success).toBe(true);
      expect(result.transactionId).toBe('0xTxHash123');
      expect(mockContract.mintNFT).toHaveBeenCalled();
    });

    it('should handle minting errors', async () => {
      mockContract.mintNFT.mockRejectedValue(new Error('Minting failed'));

      const result = await blockchainService.mintNFT(
        '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
        'ipfs://QmTest',
        'rare'
      );

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('extractNFTIdFromReceipt', () => {
    it('should extract NFT ID from event logs', async () => {
      const mockReceipt = {
        logs: [
          {
            topics: [],
            data: '',
          },
        ],
      };

      mockContract.interface.parseLog.mockReturnValue({
        name: 'NFTMinted',
        args: { nft_id: 123n },
      });

      const nftId = await blockchainService.extractNFTIdFromReceipt(mockReceipt);

      expect(nftId.toString()).toBe('123');
    });

    it('should fallback to totalSupply if no event found', async () => {
      const mockReceipt = { logs: [] };
      mockContract.interface.parseLog.mockImplementation(() => {
        throw new Error('Not our event');
      });
      mockContract.totalSupply.mockResolvedValue(5n);

      const nftId = await blockchainService.extractNFTIdFromReceipt(mockReceipt);

      expect(nftId.toString()).toBe('5');
    });
  });
});

