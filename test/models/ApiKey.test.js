import { jest } from '@jest/globals';
import { ApiKey } from '../../src/models/ApiKey.js';
import { createDbMock } from '../utils/mocks.js';
import crypto from 'crypto';

// Mock database
jest.mock('../../src/config/database.js', () => {
  const { mockPool } = createDbMock();
  return {
    default: mockPool,
  };
});

describe('ApiKey Model', () => {
  let mockQuery;

  beforeEach(() => {
    const { mockPool, mockQuery: query } = createDbMock();
    jest.resetModules();
    mockQuery = query;
  });

  describe('generateKeyPair', () => {
    it('should generate API key with bdag_ prefix', () => {
      const { apiKey, apiSecret } = ApiKey.generateKeyPair();
      
      expect(apiKey).toMatch(/^bdag_[a-f0-9]{64}$/);
      expect(apiSecret).toMatch(/^[a-f0-9]{128}$/);
    });

    it('should generate unique key pairs', () => {
      const pair1 = ApiKey.generateKeyPair();
      const pair2 = ApiKey.generateKeyPair();
      
      expect(pair1.apiKey).not.toBe(pair2.apiKey);
      expect(pair1.apiSecret).not.toBe(pair2.apiSecret);
    });
  });

  describe('create', () => {
    it('should create API key with hashed secret', async () => {
      const mockResult = {
        rows: [{
          id: 'test-id',
          key_name: 'Test Key',
          api_key: 'bdag_test123',
          is_active: true,
          rate_limit_per_minute: 60,
          created_at: new Date(),
          created_by: 'admin',
        }],
      };

      mockQuery.mockResolvedValue(mockResult);

      const result = await ApiKey.create({
        keyName: 'Test Key',
        createdBy: 'admin',
        rateLimitPerMinute: 60,
      });

      expect(result).toHaveProperty('apiKey');
      expect(result).toHaveProperty('apiSecret');
      expect(mockQuery).toHaveBeenCalled();
    });
  });

  describe('verify', () => {
    it('should verify valid API key and secret', async () => {
      const { apiKey, apiSecret } = ApiKey.generateKeyPair();
      const hashedSecret = crypto
        .createHash('sha256')
        .update(apiSecret)
        .digest('hex');

      const mockKeyRecord = {
        id: 'test-id',
        api_key: apiKey,
        api_secret: hashedSecret,
        is_active: true,
      };

      mockQuery
        .mockResolvedValueOnce({ rows: [mockKeyRecord] }) // findByKey
        .mockResolvedValueOnce({ rows: [] }); // update usage

      const result = await ApiKey.verify(apiKey, apiSecret);

      expect(result).toBeTruthy();
      expect(result.api_key).toBe(apiKey);
    });

    it('should reject invalid secret', async () => {
      const { apiKey } = ApiKey.generateKeyPair();
      const wrongSecret = 'wrong-secret';

      const mockKeyRecord = {
        id: 'test-id',
        api_key: apiKey,
        api_secret: 'different-hash',
        is_active: true,
      };

      mockQuery.mockResolvedValue({ rows: [mockKeyRecord] });

      const result = await ApiKey.verify(apiKey, wrongSecret);

      expect(result).toBeNull();
    });

    it('should reject inactive keys', async () => {
      const { apiKey, apiSecret } = ApiKey.generateKeyPair();

      const mockKeyRecord = {
        id: 'test-id',
        api_key: apiKey,
        api_secret: 'hash',
        is_active: false,
      };

      mockQuery.mockResolvedValue({ rows: [mockKeyRecord] });

      const result = await ApiKey.verify(apiKey, apiSecret);

      expect(result).toBeNull();
    });
  });

  describe('isIpAllowed', () => {
    it('should allow all IPs when no restrictions', () => {
      const keyRecord = { allowed_ips: null };
      expect(ApiKey.isIpAllowed(keyRecord, '192.168.1.1')).toBe(true);
    });

    it('should allow IP in allowed list', () => {
      const keyRecord = { allowed_ips: ['192.168.1.1', '10.0.0.1'] };
      expect(ApiKey.isIpAllowed(keyRecord, '192.168.1.1')).toBe(true);
    });

    it('should reject IP not in allowed list', () => {
      const keyRecord = { allowed_ips: ['192.168.1.1'] };
      expect(ApiKey.isIpAllowed(keyRecord, '10.0.0.1')).toBe(false);
    });
  });
});

