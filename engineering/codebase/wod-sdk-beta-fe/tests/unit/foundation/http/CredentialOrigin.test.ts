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

describe('the origin is compared whole, not by host', () => {
  beforeEach(() => vi.stubGlobal('location', { origin: 'https://app.example' }));
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ['another port on the same host', 'https://app.example:8443/x'],
    ['another scheme on the same host', 'http://app.example/x'],
  ])('%s is cross-origin: no bearer, no antiforgery header, no cookies', async (_name, url) => {
    const { fetch, getAuthToken, getToken, client } = setup({ credentials: 'include' });

    await client.post(url, { body: {} });

    expect(sentHeaders(fetch).get('Authorization')).toBeNull();
    expect(sentHeaders(fetch).get('X-XSRF-TOKEN')).toBeNull();
    expect(fetch.mock.calls[0]?.[1]?.credentials).toBe('same-origin');
    expect(getAuthToken).not.toHaveBeenCalled();
    expect(getToken).not.toHaveBeenCalled();
  });

  it('the default port written out stays on the origin', async () => {
    const { fetch, client } = setup();

    await client.post('https://app.example:443/x', { body: {} });

    expect(sentHeaders(fetch).get('Authorization')).toBe('Bearer t');
  });
});

describe('cookies stay on the base origin', () => {
  beforeEach(() => vi.stubGlobal('location', { origin: 'https://app.example' }));
  afterEach(() => vi.unstubAllGlobals());

  const credentialsOf = (fetch: FetchSpy, call = 0) => fetch.mock.calls[call]?.[1]?.credentials;

  it("credentials 'include' is withheld from a cross-origin request", async () => {
    const { fetch, client } = setup({ credentials: 'include' });

    await client.post('https://other.example/x', { body: {} });
    await client.get('//other.example/x');

    expect(credentialsOf(fetch, 0)).toBe('same-origin');
    expect(credentialsOf(fetch, 1)).toBe('same-origin');
  });

  it("credentials 'include' still goes to the base origin", async () => {
    const { fetch, client } = setup({ credentials: 'include' });

    await client.post('/x', { body: {} });
    await client.post('https://app.example/x', { body: {} });

    expect(credentialsOf(fetch, 0)).toBe('include');
    expect(credentialsOf(fetch, 1)).toBe('include');
  });

  it("an absolute baseUrl's own requests keep 'include' and a path that turns its host into another loses it", async () => {
    const { fetch, client } = setup({ baseUrl: 'https://api.example', credentials: 'include' });

    await client.post('/x', { body: {} });
    await client.post('.evil.example/x', { body: {} });

    expect(fetch.mock.calls[1]?.[0]).toBe('https://api.example.evil.example/x');
    expect(credentialsOf(fetch, 0)).toBe('include');
    expect(credentialsOf(fetch, 1)).toBe('same-origin');
  });

  it('the other modes go out as set, and an unset one stays unset', async () => {
    const omit = setup({ credentials: 'omit' });
    const same = setup({ credentials: 'same-origin' });
    const unset = setup();

    await omit.client.get('https://other.example/x');
    await same.client.get('https://other.example/x');
    await unset.client.get('https://other.example/x');

    expect(credentialsOf(omit.fetch)).toBe('omit');
    expect(credentialsOf(same.fetch)).toBe('same-origin');
    expect(unset.fetch.mock.calls[0]?.[1]).not.toHaveProperty('credentials');
  });

  it('a retry of a cross-origin request still withholds the cookies', async () => {
    const { fetch, client } = setup({
      credentials: 'include',
      retry: { maxRetries: 1, backoff: BackoffStrategy.Constant, baseDelayMs: 0 },
    });
    fetch.mockResolvedValueOnce(new Response(null, { status: 503 })).mockResolvedValueOnce(ok());

    await client.get('https://other.example/x');

    expect(fetch).toHaveBeenCalledTimes(2);
    expect(credentialsOf(fetch, 0)).toBe('same-origin');
    expect(credentialsOf(fetch, 1)).toBe('same-origin');
  });
});

describe('a 401 signs the session out only when it answers the base origin', () => {
  beforeEach(() => vi.stubGlobal('location', { origin: 'https://app.example' }));
  afterEach(() => vi.unstubAllGlobals());

  function unauthorized(options: Partial<ApiClientOptions> = {}) {
    const onUnauthorized = vi.fn();
    const made = setup({ onUnauthorized, ...options });
    made.fetch.mockImplementation(async () => new Response(null, { status: 401 }));
    return { ...made, onUnauthorized };
  }

  it('a 401 from another origin does not reach onUnauthorized and stays a failure for the caller', async () => {
    const { client, onUnauthorized } = unauthorized({ credentials: 'include' });

    const outcome = await client.get('https://other.example/x');

    expect(outcome).toMatchObject({ ok: false, failure: { code: 'http', status: 401 } });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it.each([
    ['another port', 'https://app.example:8443/x'],
    ['another scheme', 'http://app.example/x'],
    ['a protocol-relative host', '//other.example/x'],
  ])('a 401 from %s does not reach onUnauthorized', async (_name, url) => {
    const { client, onUnauthorized } = unauthorized();

    await client.get(url);

    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('a 401 from the base origin does', async () => {
    const { client, onUnauthorized } = unauthorized();

    const outcome = await client.get('/x');
    await client.get('https://app.example/y');

    expect(outcome).toMatchObject({ ok: false, failure: { code: 'http', status: 401 } });
    expect(onUnauthorized).toHaveBeenCalledTimes(2);
    expect(onUnauthorized).toHaveBeenCalledWith(expect.objectContaining({ status: 401 }), undefined);
  });

  it("a 401 from an absolute baseUrl's origin does, and one from a host that only starts like it does not", async () => {
    const { client, onUnauthorized } = unauthorized({ baseUrl: 'https://api.example' });

    await client.get('/x');
    await client.get('.evil.example/y');

    expect(onUnauthorized).toHaveBeenCalledTimes(1);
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
