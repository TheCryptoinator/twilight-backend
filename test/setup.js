// Test setup file
import { jest } from '@jest/globals';

// Mock environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-min-32-characters-long';
process.env.ADMIN_USERNAME = 'admin';
process.env.ADMIN_PASSWORD = 'admin123';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test_db';
process.env.PRIVATE_KEY = '0x0000000000000000000000000000000000000000000000000000000000000001';
process.env.SMART_CONTRACT_ADDRESS = '0x0000000000000000000000000000000000000000';

// Suppress console output in tests (unless needed)
global.console = {
  ...console,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};

