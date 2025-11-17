import { jest } from '@jest/globals';
import { authenticateDashboard, generateDashboardToken } from '../../src/middleware/auth.js';
import jwt from 'jsonwebtoken';
import { createRequestMock, createResponseMock } from '../utils/mocks.js';

jest.mock('../../src/utils/logger.js', () => ({
  logger: {
    warn: jest.fn(),
    info: jest.fn(),
    error: jest.fn(),
  },
}));

describe('Auth Middleware', () => {
  beforeEach(() => {
    process.env.JWT_SECRET = 'test-secret-key-min-32-characters-long';
    process.env.ADMIN_USERNAME = 'admin';
    process.env.ADMIN_PASSWORD = 'admin123';
    jest.clearAllMocks();
  });

  describe('authenticateDashboard', () => {
    it('should authenticate valid token', () => {
      const token = jwt.sign(
        { username: 'admin', role: 'admin' },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      const req = createRequestMock({
        headers: { 'x-auth-token': token },
      });
      const res = createResponseMock();
      const next = jest.fn();

      authenticateDashboard(req, res, next);

      expect(next).toHaveBeenCalled();
      expect(req.user).toHaveProperty('username', 'admin');
    });

    it('should reject request without token', () => {
      const req = createRequestMock({ headers: {} });
      const res = createResponseMock();
      const next = jest.fn();

      authenticateDashboard(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: 'Authentication required',
        })
      );
      expect(next).not.toHaveBeenCalled();
    });

    it('should reject invalid token', () => {
      const req = createRequestMock({
        headers: { 'x-auth-token': 'invalid-token' },
      });
      const res = createResponseMock();
      const next = jest.fn();

      authenticateDashboard(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(next).not.toHaveBeenCalled();
    });
  });

  describe('generateDashboardToken', () => {
    it('should generate token for valid credentials', () => {
      const req = createRequestMock({
        body: { username: 'admin', password: 'admin123' },
      });
      const res = createResponseMock();

      generateDashboardToken(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          token: expect.any(String),
        })
      );
    });

    it('should reject invalid credentials', () => {
      const req = createRequestMock({
        body: { username: 'admin', password: 'wrong' },
      });
      const res = createResponseMock();

      generateDashboardToken(req, res);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: 'Invalid credentials',
        })
      );
    });
  });
});

