import { jest } from '@jest/globals';
import { orderNFT } from '../../src/controllers/orderController.js';
import { Winner } from '../../src/models/Winner.js';
import { ImageBank } from '../../src/models/ImageBank.js';
import { getBlockchainService } from '../../src/services/blockchain.js';
import { getIPFSService } from '../../src/services/ipfs.js';
import { createRequestMock, createResponseMock } from '../utils/mocks.js';

jest.mock('../../src/models/Winner.js');
jest.mock('../../src/models/ImageBank.js');
jest.mock('../../src/services/blockchain.js');
jest.mock('../../src/services/ipfs.js');
jest.mock('../../src/utils/logger.js', () => ({
  logger: {
    info: jest.fn(),
    error: jest.fn(),
  },
}));

describe('Order Controller', () => {
  let req, res;

  beforeEach(() => {
    req = createRequestMock({
      app: {
        get: jest.fn().mockReturnValue(null), // WebSocket IO
      },
    });
    res = createResponseMock();
    jest.clearAllMocks();
  });

  it('should create order with valid data', async () => {
    const mockImage = {
      id: 'image-id',
      image_name: 'Test NFT',
      image_url: '/images/rare/test.png',
    };

    const mockWinner = {
      id: 'winner-id',
      user_email: 'test@example.com',
      wallet_address: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
      nft_type: 'rare',
    };

    ImageBank.findByType.mockResolvedValue([mockImage]);
    Winner.create.mockResolvedValue(mockWinner);

    req.body = {
      user_email: 'test@example.com',
      wallet_address: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
      nft_type: 'rare',
    };

    await orderNFT(req, res);

    expect(res.status).toHaveBeenCalledWith(202);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        message: 'NFT order received and processing',
      })
    );
  });

  it('should reject order with missing fields', async () => {
    req.body = {
      user_email: 'test@example.com',
      // Missing wallet_address and nft_type
    };

    await orderNFT(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        error: 'Validation Error',
      })
    );
  });

  it('should reject invalid wallet address', async () => {
    req.body = {
      user_email: 'test@example.com',
      wallet_address: 'invalid-address',
      nft_type: 'rare',
    };

    await orderNFT(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('should reject invalid NFT type', async () => {
    req.body = {
      user_email: 'test@example.com',
      wallet_address: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
      nft_type: 'invalid',
    };

    await orderNFT(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
  });
});

