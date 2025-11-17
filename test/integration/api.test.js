import { jest } from '@jest/globals';
import request from 'supertest';
import app from '../../src/server.js';

// Mock external dependencies
jest.mock('../../src/config/database.js', () => ({
  default: {
    query: jest.fn().mockResolvedValue({ rows: [] }),
    end: jest.fn(),
  },
}));

jest.mock('../../src/services/blockchain.js', () => ({
  getBlockchainService: jest.fn(),
}));

jest.mock('../../src/services/ipfs.js', () => ({
  getIPFSService: jest.fn(),
}));

jest.mock('../../src/websocket/socketHandler.js', () => ({
  initializeWebSocket: jest.fn().mockReturnValue({
    on: jest.fn(),
    emit: jest.fn(),
  }),
}));

describe('API Integration Tests', () => {
  describe('Health Check', () => {
    it('should return health status', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('service', 'NFT Minting Backend');
    });
  });

  describe('Dashboard Login', () => {
    it('should login with valid credentials', async () => {
      const response = await request(app)
        .post('/api/dashboard/login')
        .send({
          username: 'admin',
          password: 'admin123',
        })
        .expect(200);

      expect(response.body).toHaveProperty('token');
      expect(response.body).toHaveProperty('success', true);
    });

    it('should reject invalid credentials', async () => {
      await request(app)
        .post('/api/dashboard/login')
        .send({
          username: 'admin',
          password: 'wrong',
        })
        .expect(401);
    });
  });

  describe('NFT Query', () => {
    it('should query NFTs for address', async () => {
      const response = await request(app)
        .get('/api/nfts/0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb')
        .expect(200);

      expect(response.body).toHaveProperty('address');
      expect(response.body).toHaveProperty('count');
      expect(response.body).toHaveProperty('nfts');
    });

    it('should reject invalid address', async () => {
      await request(app)
        .get('/api/nfts/invalid-address')
        .expect(400);
    });
  });

  describe('404 Handler', () => {
    it('should return 404 for unknown routes', async () => {
      const response = await request(app)
        .get('/api/unknown-route')
        .expect(404);

      expect(response.body).toHaveProperty('error', 'Not Found');
    });
  });
});

