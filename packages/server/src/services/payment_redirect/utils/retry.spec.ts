import { afterEach, describe, expect, it, vi } from 'vitest';

import { retry } from './retry.js';

describe('retry', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns the result on the first successful attempt without delay', async () => {
    const fn = vi.fn().mockResolvedValue('ok');

    await expect(retry(fn)).resolves.toBe('ok');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('retries until success, waiting between attempts', async () => {
    vi.useFakeTimers();
    const fn = vi.fn().mockRejectedValueOnce(new Error('nope')).mockResolvedValueOnce('ok');

    const promise = retry(fn, { attempts: 3, delay: 10 });
    await vi.runAllTimersAsync();

    await expect(promise).resolves.toBe('ok');
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('throws the last error after exhausting all attempts', async () => {
    vi.useFakeTimers();
    const fn = vi.fn().mockRejectedValue(new Error('boom'));

    const promise = retry(fn, { attempts: 2, delay: 10 }).catch((error) => error);
    await vi.runAllTimersAsync();

    await expect(promise).resolves.toEqual(new Error('boom'));
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('throws at once on an error that must not be retried', async () => {
    const error = new Error('timeout');
    const fn = vi.fn().mockRejectedValue(error);

    await expect(retry(fn, { attempts: 3, delay: 10, shouldRetry: () => false })).rejects.toBe(
      error,
    );
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('throws the last error once the maximum wait is reached', async () => {
    vi.useFakeTimers();
    const fn = vi.fn().mockRejectedValue(new Error('boom'));
    const onMaxWaitReached = vi.fn();

    const promise = retry(fn, {
      attempts: 10,
      delay: 5000,
      maxWaitMs: 12000,
      onMaxWaitReached,
    }).catch((error) => error);
    await vi.runAllTimersAsync();

    await expect(promise).resolves.toEqual(new Error('boom'));
    // 0 s, 5 s, 10 s: a 4th call at 15 s would pass the 12 s maximum wait.
    expect(fn).toHaveBeenCalledTimes(3);
    expect(onMaxWaitReached).toHaveBeenCalledWith({ attempts: 3, elapsedMs: 10000 });
  });
});
