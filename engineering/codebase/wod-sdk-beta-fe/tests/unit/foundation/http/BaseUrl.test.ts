import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApiClient, type ApiClientOptions } from '@src/foundation/http';

const ok = () => new Response(JSON.stringify({ data: 1 }), { headers: { 'Content-Type': 'application/json' } });

async function requested(options: Partial<ApiClientOptions>, path: string): Promise<unknown> {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => ok());
  await createApiClient({ fetch, ...options }).get(path);
  return fetch.mock.calls[0]?.[0];
}

describe('the slashes a baseUrl ends with', () => {
  beforeEach(() => vi.stubGlobal('location', { origin: 'https://app.example' }));
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ['https://api.example/', '/a', 'https://api.example/a'],
    ['https://api.example/v1//', '/a', 'https://api.example/v1/a'],
    ['https://api.example', '/a', 'https://api.example/a'],
    ['/', '/a', '/a'],
    ['/api/', '/a?q=1', '/api/a?q=1'],
  ])('%s joins %s as %s', async (baseUrl, path, expected) => {
    expect(await requested({ baseUrl }, path)).toBe(expected);
  });

  it('stays one slash before a path that has none, so it never runs into the host or the last segment', async () => {
    expect(await requested({ baseUrl: 'https://api.example/api/' }, 'users')).toBe('https://api.example/api/users');
    expect(await requested({ baseUrl: 'https://api.example/' }, '.evil.example/x')).toBe(
      'https://api.example/.evil.example/x',
    );
  });

  it('keeps a `/` base on the home origin, where a doubled slash would name another host', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(async () => ok());
    const getAuthToken = vi.fn(() => 't');

    await createApiClient({ fetch, baseUrl: '/', getAuthToken }).get('/users');

    expect(new Headers(fetch.mock.calls[0]?.[1]?.headers).get('Authorization')).toBe('Bearer t');
  });

  it('joins the antiforgery refresh path the same way', async () => {
    const rejected = () => new Response(null, { status: 400 });
    const fetch = vi.fn<typeof globalThis.fetch>(async () => ok()).mockResolvedValueOnce(rejected());
    const client = createApiClient({
      fetch,
      baseUrl: 'https://api.example/',
      antiforgery: { getToken: () => 'x', refreshPath: '/session', isRejection: () => true },
    });

    await client.post('/a', { body: {} });

    expect(fetch.mock.calls.map(([url]) => url)).toEqual([
      'https://api.example/a',
      'https://api.example/session',
      'https://api.example/a',
    ]);
  });
});
