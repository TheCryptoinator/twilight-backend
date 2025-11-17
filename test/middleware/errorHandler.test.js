import { jest } from '@jest/globals';
import { errorHandler, asyncHandler, notFoundHandler } from '../../src/middleware/errorHandler.js';
import { createRequestMock, createResponseMock } from '../utils/mocks.js';

jest.mock('../../src/utils/logger.js', () => ({
  logger: {
    error: jest.fn(),
  },
}));

describe('Error Handler Middleware', () => {
  let req, res, next;

  beforeEach(() => {
    req = createRequestMock();
    res = createResponseMock();
    next = jest.fn();
    process.env.NODE_ENV = 'test';
    jest.clearAllMocks();
  });

  describe('errorHandler', () => {
    it('should handle ValidationError', () => {
      const error = new Error('Validation failed');
      error.name = 'ValidationError';

      errorHandler(error, req, res, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: 'Validation Error',
        })
      );
    });

    it('should handle UnauthorizedError', () => {
      const error = new Error('Unauthorized');
      error.name = 'UnauthorizedError';

      errorHandler(error, req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
    });

    it('should handle database unique violation', () => {
      const error = new Error('Duplicate');
      error.code = '23505';

      errorHandler(error, req, res, next);

      expect(res.status).toHaveBeenCalledWith(409);
    });

    it('should handle generic errors', () => {
      const error = new Error('Something went wrong');
      error.status = 500;

      errorHandler(error, req, res, next);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  describe('asyncHandler', () => {
    it('should catch async errors', async () => {
      const asyncFn = async () => {
        throw new Error('Async error');
      };

      const handler = asyncHandler(asyncFn);
      await handler(req, res, next);

      expect(next).toHaveBeenCalledWith(expect.any(Error));
    });

    it('should pass through successful requests', async () => {
      const asyncFn = async (req, res) => {
        res.json({ success: true });
      };

      const handler = asyncHandler(asyncFn);
      await handler(req, res, next);

      expect(res.json).toHaveBeenCalledWith({ success: true });
    });
  });

  describe('notFoundHandler', () => {
    it('should return 404 for unknown routes', () => {
      req.method = 'GET';
      req.path = '/unknown';

      notFoundHandler(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: 'Not Found',
        })
      );
    });
  });
});

