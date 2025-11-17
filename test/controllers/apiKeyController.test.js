import { jest } from '@jest/globals';
import {
  getAllApiKeys,
  createApiKey,
  updateApiKey,
  deleteApiKey,
} from '../../src/controllers/apiKeyController.js';
import { ApiKey } from '../../src/models/ApiKey.js';
import { createRequestMock, createResponseMock } from '../utils/mocks.js';

jest.mock('../../src/models/ApiKey.js');
jest.mock('../../src/utils/logger.js', () => ({
  logger: {
    error: jest.fn(),
  },
}));

describe('API Key Controller', () => {
  let req, res;

  beforeEach(() => {
    req = createRequestMock({
      user: { username: 'admin' },
    });
    res = createResponseMock();
    jest.clearAllMocks();
  });

  describe('getAllApiKeys', () => {
    it('should return all API keys with masked secrets', async () => {
      const mockKeys = [
        {
          id: '1',
          api_key: 'bdag_1234567890123456789012345678901234567890123456789012345678901234',
          key_name: 'Test Key',
        },
      ];

      ApiKey.findAll.mockResolvedValue(mockKeys);

      await getAllApiKeys(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          apiKeys: expect.arrayContaining([
            expect.objectContaining({
              api_key: expect.stringContaining('...'),
            }),
          ]),
        })
      );
    });
  });

  describe('createApiKey', () => {
    it('should create new API key', async () => {
      const mockKeyData = {
        id: 'test-id',
        key_name: 'Test Key',
        api_key: 'bdag_test',
        apiSecret: 'secret123',
        rate_limit_per_minute: 60,
        created_at: new Date(),
      };

      ApiKey.create.mockResolvedValue(mockKeyData);

      req.body = {
        keyName: 'Test Key',
        rateLimitPerMinute: 60,
      };

      await createApiKey(req, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'API key created successfully',
          apiKey: expect.objectContaining({
            apiKey: 'bdag_test',
            apiSecret: 'secret123',
          }),
        })
      );
    });

    it('should reject missing keyName', async () => {
      req.body = {};

      await createApiKey(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
    });
  });

  describe('updateApiKey', () => {
    it('should update API key', async () => {
      const mockUpdated = {
        id: 'test-id',
        key_name: 'Updated Key',
        api_key: 'bdag_test',
        is_active: true,
      };

      ApiKey.update.mockResolvedValue(mockUpdated);

      req.params = { id: 'test-id' };
      req.body = { key_name: 'Updated Key' };

      await updateApiKey(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'API key updated successfully',
        })
      );
    });
  });

  describe('deleteApiKey', () => {
    it('should delete API key', async () => {
      ApiKey.delete.mockResolvedValue({ id: 'test-id' });

      req.params = { id: 'test-id' };

      await deleteApiKey(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'API key deleted successfully',
        })
      );
    });

    it('should return 404 if key not found', async () => {
      ApiKey.delete.mockResolvedValue(null);

      req.params = { id: 'non-existent' };

      await deleteApiKey(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
    });
  });
});

