import { jest } from '@jest/globals';
import { Winner } from '../../src/models/Winner.js';
import { createDbMock } from '../utils/mocks.js';

jest.mock('../../src/config/database.js', () => {
  const { mockPool } = createDbMock();
  return { default: mockPool };
});

describe('Winner Model', () => {
  let mockQuery;

  beforeEach(() => {
    const { mockPool, mockQuery: query } = createDbMock();
    jest.resetModules();
    mockQuery = query;
  });

  describe('create', () => {
    it('should create winner record', async () => {
      const mockWinner = {
        id: 'test-id',
        user_email: 'test@example.com',
        wallet_address: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
        nft_type: 'rare',
        status: 'pending',
      };

      mockQuery.mockResolvedValue({ rows: [mockWinner] });

      const result = await Winner.create({
        user_email: 'test@example.com',
        wallet_address: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
        nft_type: 'rare',
      });

      expect(result).toHaveProperty('id');
      expect(result.status).toBe('pending');
      expect(mockQuery).toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('should find winner by ID', async () => {
      const mockWinner = {
        id: 'test-id',
        user_email: 'test@example.com',
        wallet_address: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
        nft_type: 'rare',
        status: 'completed',
      };

      mockQuery.mockResolvedValue({ rows: [mockWinner] });

      const result = await Winner.findById('test-id');

      expect(result).toEqual(mockWinner);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        ['test-id']
      );
    });

    it('should return null if not found', async () => {
      mockQuery.mockResolvedValue({ rows: [] });

      const result = await Winner.findById('non-existent');

      expect(result).toBeUndefined();
    });
  });

  describe('update', () => {
    it('should update winner status', async () => {
      const updatedWinner = {
        id: 'test-id',
        status: 'completed',
        nft_id: '123',
      };

      mockQuery.mockResolvedValue({ rows: [updatedWinner] });

      const result = await Winner.update('test-id', {
        status: 'completed',
        nft_id: '123',
      });

      expect(result.status).toBe('completed');
      expect(result.nft_id).toBe('123');
      expect(mockQuery).toHaveBeenCalled();
    });

    it('should only update allowed fields', async () => {
      mockQuery.mockResolvedValue({ rows: [{}] });

      await Winner.update('test-id', {
        status: 'completed',
        invalid_field: 'should be ignored',
      });

      const queryCall = mockQuery.mock.calls[0][0];
      expect(queryCall).not.toContain('invalid_field');
    });
  });

  describe('findAll', () => {
    it('should find all winners without filters', async () => {
      const mockWinners = [
        { id: '1', status: 'pending' },
        { id: '2', status: 'completed' },
      ];

      mockQuery.mockResolvedValue({ rows: mockWinners });

      const result = await Winner.findAll();

      expect(result).toHaveLength(2);
      expect(mockQuery).toHaveBeenCalled();
    });

    it('should filter by status', async () => {
      const mockWinners = [{ id: '1', status: 'completed' }];

      mockQuery.mockResolvedValue({ rows: mockWinners });

      const result = await Winner.findAll({ status: 'completed' });

      expect(result).toHaveLength(1);
      expect(result[0].status).toBe('completed');
    });
  });
});

