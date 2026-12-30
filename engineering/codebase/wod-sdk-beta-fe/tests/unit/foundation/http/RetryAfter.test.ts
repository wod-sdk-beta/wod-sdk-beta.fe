import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiFailureExtensions, ApiFailureFactory, createApiClient, type ApiClientOptions } from '@src/foundation/http';
import { BackoffStrategy, type RetryPolicy } from '@src/foundation/resilience';

const ok = () => new Response(JSON.stringify({ data: 1 }), { headers: { 'Content-Type': 'application/json' } });
const failed = (status: number, retryAfter?: string) =>
  new Response(null, { status, ...(retryAfter === undefined ? {} : { headers: { 'Retry-After': retryAfter } }) });

const policy = (overrides: Partial<RetryPolicy> = {}): RetryPolicy => ({
  maxRetries: 2,
  backoff: BackoffStrategy.Constant,
  baseDelayMs: 100,
  maxDelayMs: 30_000,
  ...overrides,
});

function setup(retry: RetryPolicy, options: Partial<ApiClientOptions> = {}) {
  const fetch = vi.fn<typeof globalThis.fetch>();
  const client = createApiClient({ fetch, retry, ...options });
  return { fetch, client };
}

/** How many calls `fetch` has seen after the clock moved `ms` more. */
async function callsAfter(fetch: { mock: { calls: Array<unknown> } }, ms: number): Promise<number> {
  await vi.advanceTimersByTimeAsync(ms);
  return fetch.mock.calls.length;
}

describe('Retry-After', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-02T10:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('a 503 with Retry-After: 2 waits 2 s before the retry', async () => {
    const { fetch, client } = setup(policy());
    fetch.mockResolvedValueOnce(failed(503, '2')).mockResolvedValueOnce(ok());

    const pending = client.get('/x');

    expect(await callsAfter(fetch, 1_999)).toBe(1);
    expect(await callsAfter(fetch, 1)).toBe(2);
    expect(await pending).toEqual({ ok: true, value: 1 });
  });

  it('a 429 honours it too, and onRetry reports the wait that was used', async () => {
    const onRetry = vi.fn();
    const { fetch, client } = setup(policy({ onRetry }));
    fetch.mockResolvedValueOnce(failed(429, '3')).mockResolvedValueOnce(ok());

    const pending = client.get('/x');

    expect(await callsAfter(fetch, 2_999)).toBe(1);
    expect(await callsAfter(fetch, 1)).toBe(2);
    await pending;
    expect(onRetry).toHaveBeenCalledWith(expect.objectContaining({ attempt: 1, status: 429, delayMs: 3_000 }));
  });

  it('an HTTP-date Retry-After waits until that time, capped by maxDelayMs', async () => {
    const { fetch, client } = setup(policy({ maxDelayMs: 10_000 }));
    const in5s = new Date(Date.now() + 5_000).toUTCString();
    const in60s = new Date(Date.now() + 60_000).toUTCString();
    fetch
      .mockResolvedValueOnce(failed(503, in5s))
      .mockResolvedValueOnce(failed(503, in60s))
      .mockResolvedValueOnce(ok());

    const pending = client.get('/x');

    expect(await callsAfter(fetch, 4_999)).toBe(1);
    expect(await callsAfter(fetch, 1)).toBe(2);
    expect(await callsAfter(fetch, 9_999)).toBe(2);
    expect(await callsAfter(fetch, 1)).toBe(3);
    expect(await pending).toEqual({ ok: true, value: 1 });
  });

  it('caps a delta-seconds Retry-After at maxDelayMs', async () => {
    const { fetch, client } = setup(policy({ maxDelayMs: 4_000 }));
    fetch.mockResolvedValueOnce(failed(503, '3600')).mockResolvedValueOnce(ok());

    const pending = client.get('/x');

    expect(await callsAfter(fetch, 3_999)).toBe(1);
    expect(await callsAfter(fetch, 1)).toBe(2);
    await pending;
  });

  it('a huge Retry-After with no maxDelayMs waits the timer limit, not the instant a longer timer fires', async () => {
    const timerLimit = 2 ** 31 - 1;
    const onRetry = vi.fn();
    const { fetch, client } = setup({ maxRetries: 1, backoff: BackoffStrategy.Constant, baseDelayMs: 100, onRetry });
    fetch.mockResolvedValueOnce(failed(503, '99999999999')).mockResolvedValueOnce(ok());

    const pending = client.get('/x');

    expect(await callsAfter(fetch, timerLimit - 1)).toBe(1);
    expect(await callsAfter(fetch, 1)).toBe(2);
    expect(await pending).toEqual({ ok: true, value: 1 });
    expect(onRetry).toHaveBeenCalledWith(expect.objectContaining({ attempt: 1, status: 503, delayMs: timerLimit }));
  });

  it('a Retry-After of zero or a date in the past retries at once', async () => {
    const { fetch, client } = setup(policy({ baseDelayMs: 5_000, maxRetries: 2 }));
    const past = new Date(Date.now() - 60_000).toUTCString();
    fetch.mockResolvedValueOnce(failed(503, '0')).mockResolvedValueOnce(failed(429, past)).mockResolvedValueOnce(ok());

    const pending = client.get('/x');

    expect(await callsAfter(fetch, 10)).toBe(3);
    expect(await pending).toEqual({ ok: true, value: 1 });
  });

  it('falls back to the computed backoff when the header is missing or unreadable', async () => {
    const { fetch, client } = setup(policy({ maxRetries: 3 }));
    fetch
      .mockResolvedValueOnce(failed(503))
      .mockResolvedValueOnce(failed(503, 'soon'))
      .mockResolvedValueOnce(failed(503, '-5'))
      .mockResolvedValueOnce(ok());

    const pending = client.get('/x');

    expect(await callsAfter(fetch, 99)).toBe(1);
    expect(await callsAfter(fetch, 1)).toBe(2);
    expect(await callsAfter(fetch, 99)).toBe(2);
    expect(await callsAfter(fetch, 1)).toBe(3);
    expect(await callsAfter(fetch, 99)).toBe(3);
    expect(await callsAfter(fetch, 1)).toBe(4);
    await pending;
  });

  it('reads the header on 429 and 503 only', async () => {
    const { fetch, client } = setup(policy());
    fetch.mockResolvedValueOnce(failed(500, '5')).mockResolvedValueOnce(ok());

    const pending = client.get('/x');

    expect(await callsAfter(fetch, 99)).toBe(1);
    expect(await callsAfter(fetch, 1)).toBe(2);
    await pending;
  });

  it('a request is cancelled during the Retry-After wait', async () => {
    const { fetch, client } = setup(policy());
    fetch.mockResolvedValueOnce(failed(503, '30')).mockResolvedValueOnce(ok());
    const controller = new AbortController();

    const pending = client.get('/x', { signal: controller.signal });
    await vi.advanceTimersByTimeAsync(1_000);
    controller.abort();

    expect(await pending).toMatchObject({ ok: false, failure: { code: 'cancelled' } });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe('the token per attempt', () => {
  it('each attempt reads a fresh token', async () => {
    const tokens = ['a', 'b'];
    const getAuthToken = vi.fn(() => tokens.shift() ?? null);
    const { fetch, client } = setup(policy({ baseDelayMs: 0 }), { getAuthToken });
    fetch.mockResolvedValueOnce(failed(503)).mockResolvedValueOnce(ok());

    await client.get('/x');

    expect(getAuthToken).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls.map((call) => new Headers(call[1]?.headers).get('Authorization'))).toEqual([
      'Bearer a',
      'Bearer b',
    ]);
  });

  it('a token read that rejects ends the request instead of reaching fetch', async () => {
    const getAuthToken = vi.fn().mockResolvedValueOnce('a').mockRejectedValueOnce(new Error('expired'));
    const { fetch, client } = setup(policy({ baseDelayMs: 0 }), { getAuthToken });
    fetch.mockResolvedValueOnce(failed(503)).mockResolvedValueOnce(ok());

    await expect(client.get('/x')).rejects.toThrow('expired');

    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('a token read is not repeated for a request that does not retry', async () => {
    const getAuthToken = vi.fn(() => 'a');
    const { fetch, client } = setup(policy(), { getAuthToken });
    fetch.mockResolvedValueOnce(ok());

    await client.get('/x');

    expect(getAuthToken).toHaveBeenCalledOnce();
  });
});

describe('ApiFailureExtensions.retryAfterMs', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-02T10:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  const limited = (retryAfter?: string) => ApiFailureFactory.create('http', failed(429, retryAfter));

  it.each([
    ['5', 5_000],
    [' 5 ', 5_000],
    ['0', 0],
    ['Mon, 02 Mar 2026 10:00:05 GMT', 5_000],
    ['Mon, 02 Mar 2026 09:00:00 GMT', 0],
    ['-5', undefined],
    ['1.5', undefined],
    ['soon', undefined],
    [undefined, undefined],
  ])('reads %j as %s ms', (header, expected) => {
    expect(ApiFailureExtensions.retryAfterMs(limited(header))).toBe(expected);
  });

  it('reads the header by any casing and nothing from no failure', () => {
    const built = { ...limited(), headers: { 'Retry-After': '2' } };
    expect(ApiFailureExtensions.retryAfterMs(built)).toBe(2_000);
    expect(ApiFailureExtensions.retryAfterMs(undefined)).toBeUndefined();
    expect(ApiFailureExtensions.retryAfterMs(null)).toBeUndefined();
  });
});
