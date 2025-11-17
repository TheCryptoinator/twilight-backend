import { jest } from '@jest/globals';
import { ImageBank } from '../../src/models/ImageBank.js';
import fs from 'fs/promises';
import path from 'path';

jest.mock('fs/promises');
jest.mock('../../src/services/ipfs.js', () => ({
  getIPFSService: jest.fn(),
}));

describe('ImageBank Model', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create image entry', async () => {
      fs.readFile = jest.fn().mockResolvedValue('[]');
      fs.writeFile = jest.fn().mockResolvedValue();
      fs.mkdir = jest.fn().mockResolvedValue();

      const result = await ImageBank.create({
        image_name: 'Test NFT',
        image_type: 'rare',
        filename: 'test.png',
      });

      expect(result).toHaveProperty('id');
      expect(result.image_name).toBe('Test NFT');
      expect(result.image_type).toBe('rare');
      expect(result.image_url).toContain('/images/rare/test.png');
    });

    it('should optionally upload to IPFS', async () => {
      const { getIPFSService } = await import('../../src/services/ipfs.js');
      const mockIPFS = {
        uploadJSON: jest.fn().mockResolvedValue({
          success: true,
          ipfsHash: 'QmTest',
          ipfsUrl: 'https://ipfs.io/ipfs/QmTest',
        }),
      };
      getIPFSService.mockReturnValue(mockIPFS);

      fs.readFile = jest.fn().mockResolvedValue('[]');
      fs.writeFile = jest.fn().mockResolvedValue();
      fs.mkdir = jest.fn().mockResolvedValue();

      const result = await ImageBank.create({
        image_name: 'Test NFT',
        image_type: 'rare',
        filename: 'test.png',
      }, true); // Enable IPFS

      expect(result).toHaveProperty('ipfs_hash');
    });
  });

  describe('findAll', () => {
    it('should return all images', async () => {
      const mockImages = [
        { id: '1', image_type: 'common' },
        { id: '2', image_type: 'rare' },
      ];

      fs.readFile = jest.fn().mockResolvedValue(JSON.stringify(mockImages));

      const result = await ImageBank.findAll();

      expect(result).toHaveLength(2);
    });

    it('should filter by type', async () => {
      const mockImages = [
        { id: '1', image_type: 'common' },
        { id: '2', image_type: 'rare' },
      ];

      fs.readFile = jest.fn().mockResolvedValue(JSON.stringify(mockImages));

      const result = await ImageBank.findAll({ image_type: 'rare' });

      expect(result).toHaveLength(1);
      expect(result[0].image_type).toBe('rare');
    });
  });

  describe('findById', () => {
    it('should find image by ID', async () => {
      const mockImages = [
        { id: 'test-id', image_name: 'Test' },
        { id: 'other-id', image_name: 'Other' },
      ];

      fs.readFile = jest.fn().mockResolvedValue(JSON.stringify(mockImages));

      const result = await ImageBank.findById('test-id');

      expect(result).toBeTruthy();
      expect(result.id).toBe('test-id');
    });

    it('should return null if not found', async () => {
      fs.readFile = jest.fn().mockResolvedValue('[]');

      const result = await ImageBank.findById('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('findByType', () => {
    it('should return images of specific type', async () => {
      const mockImages = [
        { id: '1', image_type: 'common' },
        { id: '2', image_type: 'rare' },
        { id: '3', image_type: 'common' },
      ];

      fs.readFile = jest.fn().mockResolvedValue(JSON.stringify(mockImages));

      const result = await ImageBank.findByType('common');

      expect(result).toHaveLength(2);
      expect(result.every(img => img.image_type === 'common')).toBe(true);
    });
  });
});

