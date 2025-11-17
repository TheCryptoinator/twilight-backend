import { jest } from '@jest/globals';
import { IPFSService } from '../../src/services/ipfs.js';
import { retryWithBackoff } from '../../src/utils/retry.js';

jest.mock('ipfs-http-client', () => ({
  create: jest.fn(),
}));

jest.mock('../../src/utils/retry.js', () => ({
  retryWithBackoff: jest.fn((fn) => fn()),
}));

jest.mock('../../src/utils/logger.js', () => ({
  logger: {
    info: jest.fn(),
    error: jest.fn(),
  },
}));

describe('IPFS Service', () => {
  let ipfsService;
  let mockIPFS;

  beforeEach(() => {
    mockIPFS = {
      add: jest.fn(),
    };

    const { create } = require('ipfs-http-client');
    create.mockReturnValue(mockIPFS);

    ipfsService = new IPFSService();
    jest.clearAllMocks();
  });

  describe('uploadImage', () => {
    it('should upload image from filesystem', async () => {
      const fsModule = await import('fs/promises');
      fsModule.readFile = jest.fn().mockResolvedValue(Buffer.from('image-data'));

      mockIPFS.add.mockResolvedValue({
        cid: { toString: () => 'QmTest123' },
      });

      const result = await ipfsService.uploadImage('/images/common/test.png');

      expect(result.success).toBe(true);
      expect(result.ipfsHash).toBe('QmTest123');
      expect(mockIPFS.add).toHaveBeenCalled();
    });

    it('should handle upload errors', async () => {
      mockIPFS.add.mockRejectedValue(new Error('Upload failed'));

      const result = await ipfsService.uploadImage('/images/common/test.png');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('uploadMetadata', () => {
    it('should upload metadata JSON', async () => {
      const metadata = { name: 'Test NFT' };
      mockIPFS.add.mockResolvedValue({
        cid: { toString: () => 'QmMetadata123' },
      });

      const result = await ipfsService.uploadMetadata(metadata);

      expect(result.success).toBe(true);
      expect(result.ipfsHash).toBe('QmMetadata123');
    });
  });

  describe('uploadJSON', () => {
    it('should upload JSON data', async () => {
      const data = { config: 'test' };
      mockIPFS.add.mockResolvedValue({
        cid: { toString: () => 'QmJSON123' },
      });

      const result = await ipfsService.uploadJSON(data);

      expect(result.success).toBe(true);
      expect(result.ipfsHash).toBe('QmJSON123');
    });
  });

  describe('getJSON', () => {
    it('should retrieve JSON from IPFS', async () => {
      const mockData = { test: 'data' };
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue(mockData),
      });

      const result = await ipfsService.getJSON('QmTest123');

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockData);
    });

    it('should handle fetch errors', async () => {
      global.fetch = jest.fn().mockRejectedValue(new Error('Fetch failed'));

      const result = await ipfsService.getJSON('QmTest123');

      expect(result.success).toBe(false);
    });
  });
});

