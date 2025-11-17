import { jest } from '@jest/globals';
import { authenticateApiKey } from '../../src/middleware/apiKeyAuth.js';
import { ApiKey } from '../../src/models/ApiKey.js';
import { createRequestMock, createResponseMock } from '../utils/mocks.js';

jest.mock('../../src/models/ApiKey.js');
jest.mock('../../src/utils/logger.js', () => ({
  logger: {
    error: jest.fn(),
  },
}));

describe('API Key Authentication Middleware', () => {
  let req, res, next;

  beforeEach(() => {
    req = createRequestMock();
    res = createResponseMock();
    next = jest.fn();
    jest.clearAllMocks();
  });

  it('should authenticate valid API key and secret', async () => {
    const { apiKey, apiSecret } = ApiKey.generateKeyPair();
    const mockKeyRecord = {
      id: 'test-id',
      api_key: apiKey,
      is_active: true,
      allowed_ips: null,
    };

    ApiKey.verify = jest.fn().mockResolvedValue(mockKeyRecord);
    ApiKey.isIpAllowed = jest.fn().mockReturnValue(true);

    req.headers = {
      'x-api-key': apiKey,
      'x-api-secret': apiSecret,
    };
    req.ip = '127.0.0.1';

    await authenticateApiKey(req, res, next);

    expect(ApiKey.verify).toHaveBeenCalledWith(apiKey, apiSecret);
    expect(next).toHaveBeenCalled();
    expect(req.apiKey).toEqual(mockKeyRecord);
  });

  it('should reject request without API key', async () => {
    req.headers = {};

    await authenticateApiKey(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        error: 'Unauthorized',
      })
    );
    expect(next).not.toHaveBeenCalled();
  });

  it('should reject invalid API key', async () => {
    ApiKey.verify = jest.fn().mockResolvedValue(null);

    req.headers = {
      'x-api-key': 'invalid',
      'x-api-secret': 'invalid',
    };

    await authenticateApiKey(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('should reject IP not in allowed list', async () => {
    const { apiKey, apiSecret } = ApiKey.generateKeyPair();
    const mockKeyRecord = {
      id: 'test-id',
      api_key: apiKey,
      is_active: true,
      allowed_ips: ['192.168.1.1'],
    };

    ApiKey.verify = jest.fn().mockResolvedValue(mockKeyRecord);
    ApiKey.isIpAllowed = jest.fn().mockReturnValue(false);

    req.headers = {
      'x-api-key': apiKey,
      'x-api-secret': apiSecret,
    };
    req.ip = '10.0.0.1';

    await authenticateApiKey(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });
});

