import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApiClient, type ApiClientOptions } from '@src/foundation/http';
import { BackoffStrategy } from '@src/foundation/resilience';

const ok = () => new Response(JSON.stringify({ data: 1 }), { headers: { 'Content-Type': 'application/json' } });

type FetchSpy = ReturnType<typeof vi.fn<typeof globalThis.fetch>>;

const sentHeaders = (fetch: FetchSpy, call = 0): Headers => new Headers(fetch.mock.calls[call]?.[1]?.headers);

function setup(options: Partial<ApiClientOptions> = {}) {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => ok());
  const getAuthToken = vi.fn(() => 't');
  const getToken = vi.fn(() => 'x');
  const client = createApiClient({ fetch, getAuthToken, antiforgery: { getToken }, ...options });
  return { fetch, getAuthToken, getToken, client };
}

describe('credentials stay on the base origin', () => {
  beforeEach(() => vi.stubGlobal('location', { origin: 'https://app.example' }));
  afterEach(() => vi.unstubAllGlobals());

  it('a cross-origin absolute path gets no bearer or antiforgery header', async () => {
    const { fetch, client } = setup();

    await client.post('https://other.example/x', { body: {} });

    expect(fetch.mock.calls[0]?.[0]).toBe('https://other.example/x');
    expect(sentHeaders(fetch).get('Authorization')).toBeNull();
    expect(sentHeaders(fetch).get('X-XSRF-TOKEN')).toBeNull();
  });

  it('a protocol-relative path counts as cross-origin', async () => {
    const { fetch, client } = setup();

    await client.post('//other.example/x', { body: {} });

    expect(sentHeaders(fetch).get('Authorization')).toBeNull();
    expect(sentHeaders(fetch).get('X-XSRF-TOKEN')).toBeNull();
  });

  it('a same-origin absolute path keeps both headers', async () => {
    const { fetch, client } = setup();

    await client.post('https://app.example/x', { body: {} });

    expect(sentHeaders(fetch).get('Authorization')).toBe('Bearer t');
    expect(sentHeaders(fetch).get('X-XSRF-TOKEN')).toBe('x');
  });

  it('a relative path keeps both headers', async () => {
    const { fetch, client } = setup();

    await client.post('/x', { body: {} });

    expect(sentHeaders(fetch).get('Authorization')).toBe('Bearer t');
    expect(sentHeaders(fetch).get('X-XSRF-TOKEN')).toBe('x');
  });

  it('reads neither token source for a cross-origin request', async () => {
    const { getAuthToken, getToken, client } = setup();

    await client.post('https://other.example/x', { body: {} });

    expect(getAuthToken).not.toHaveBeenCalled();
    expect(getToken).not.toHaveBeenCalled();
  });

  it('a backslash host separator counts as cross-origin, as the URL parser reads it', async () => {
    const { fetch, client } = setup();

    await client.post('/\\other.example/x', { body: {} });

    expect(sentHeaders(fetch).get('Authorization')).toBeNull();
    expect(sentHeaders(fetch).get('X-XSRF-TOKEN')).toBeNull();
  });

  it('a read never carries the antiforgery header, and only a same-origin read carries the bearer', async () => {
    const { fetch, client } = setup();

    await client.get('https://other.example/x');
    await client.get('/x');

    expect(sentHeaders(fetch, 0).get('Authorization')).toBeNull();
    expect(sentHeaders(fetch, 1).get('Authorization')).toBe('Bearer t');
    expect(sentHeaders(fetch, 1).get('X-XSRF-TOKEN')).toBeNull();
  });

  it('a retry of a cross-origin request still sends no credentials', async () => {
    const { fetch, getAuthToken, client } = setup({
      retry: { maxRetries: 1, backoff: BackoffStrategy.Constant, baseDelayMs: 0 },
    });
    fetch.mockResolvedValueOnce(new Response(null, { status: 503 })).mockResolvedValueOnce(ok());

    await client.get('https://other.example/x');

    expect(fetch).toHaveBeenCalledTimes(2);
    expect(sentHeaders(fetch, 1).get('Authorization')).toBeNull();
    expect(getAuthToken).not.toHaveBeenCalled();
  });
});

describe('the base origin', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('is the absolute baseUrl origin, so a host that only starts like it is cross-origin', async () => {
    vi.stubGlobal('location', { origin: 'https://app.example' });
    const { fetch, client } = setup({ baseUrl: 'https://api.example' });

    await client.post('/x', { body: {} });
    await client.post('.evil.example/x', { body: {} });
    await client.post('@evil.example/x', { body: {} });

    expect(fetch.mock.calls.map((call) => call[0])).toEqual([
      'https://api.example/x',
      'https://api.example.evil.example/x',
      'https://api.example@evil.example/x',
    ]);
    expect(sentHeaders(fetch, 0).get('Authorization')).toBe('Bearer t');
    expect(sentHeaders(fetch, 1).get('Authorization')).toBeNull();
    expect(sentHeaders(fetch, 2).get('Authorization')).toBeNull();
    expect(sentHeaders(fetch, 2).get('X-XSRF-TOKEN')).toBeNull();
  });

  it('is the page origin for a relative baseUrl', async () => {
    vi.stubGlobal('location', { origin: 'https://app.example' });
    const { fetch, client } = setup({ baseUrl: '/api' });

    await client.post('/x', { body: {} });

    expect(sentHeaders(fetch).get('Authorization')).toBe('Bearer t');
    expect(sentHeaders(fetch).get('X-XSRF-TOKEN')).toBe('x');
  });

  it('is unknown without a page and a base, so only a relative path is trusted', async () => {
    const { fetch, client } = setup();

    await client.post('/x', { body: {} });
    await client.post('https://app.example/x', { body: {} });

    expect(sentHeaders(fetch, 0).get('Authorization')).toBe('Bearer t');
    expect(sentHeaders(fetch, 1).get('Authorization')).toBeNull();
  });

  it('is unknown for an opaque page origin', async () => {
    vi.stubGlobal('location', { origin: 'null' });
    const { fetch, client } = setup();

    await client.post('https://null/x', { body: {} });

    expect(sentHeaders(fetch).get('Authorization')).toBeNull();
  });
});
