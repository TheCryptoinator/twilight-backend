import { jest } from '@jest/globals';
import { retryWithBackoff } from '../../src/utils/retry.js';

jest.mock('../../src/utils/logger.js', () => ({
  logger: {
    warn: jest.fn(),
  },
}));

describe('Retry Utility', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should succeed on first attempt', async () => {
    const fn = jest.fn().mockResolvedValue('success');

    const result = await retryWithBackoff(fn, 'test');

    expect(result).toBe('success');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('should retry on failure and succeed', async () => {
    const fn = jest.fn()
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValue('success');

    const promise = retryWithBackoff(fn, 'test');
    
    // Fast-forward timers
    await jest.runAllTimersAsync();
    const result = await promise;

    expect(result).toBe('success');
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('should fail after max attempts', async () => {
    const fn = jest.fn().mockRejectedValue(new Error('Persistent error'));

    await expect(retryWithBackoff(fn, 'test')).rejects.toThrow();
    expect(fn).toHaveBeenCalledTimes(3); // Max attempts
  });

  it('should not retry validation errors', async () => {
    const error = new Error('Validation failed');
    error.code = 'INVALID_ARGUMENT';
    const fn = jest.fn().mockRejectedValue(error);

    await expect(retryWithBackoff(fn, 'test')).rejects.toThrow();
    expect(fn).toHaveBeenCalledTimes(1); // No retry
  });
});

