import { jest } from '@jest/globals';
import { logger } from '../../src/utils/logger.js';

describe('Logger', () => {
  let originalConsole;

  beforeEach(() => {
    originalConsole = global.console;
    global.console = {
      log: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
    };
    process.env.LOG_LEVEL = 'debug';
    process.env.LOG_FORMAT = 'text';
  });

  afterEach(() => {
    global.console = originalConsole;
  });

  it('should log info messages', () => {
    logger.info('Test message', { key: 'value' });
    expect(console.log).toHaveBeenCalled();
  });

  it('should log error messages', () => {
    const error = new Error('Test error');
    logger.error('Error occurred', error);
    expect(console.error).toHaveBeenCalled();
  });

  it('should log warn messages', () => {
    logger.warn('Warning message', { key: 'value' });
    expect(console.warn).toHaveBeenCalled();
  });

  it('should respect log level', () => {
    process.env.LOG_LEVEL = 'error';
    logger.info('Should not log');
    expect(console.log).not.toHaveBeenCalled();
  });
});

