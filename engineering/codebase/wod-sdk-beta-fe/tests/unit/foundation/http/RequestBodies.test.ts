import { describe, expect, it, vi } from 'vitest';
import { createApiClient } from '@src/foundation/http';

function recorder() {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => new Response('{"data":1}', { status: 200 }));
  const client = createApiClient({ fetch: fetch as unknown as typeof globalThis.fetch });
  const last = () => {
    const [url, init] = fetch.mock.calls.at(-1)!;
    return { url: String(url), body: init?.body, headers: new Headers(init?.headers) };
  };
  return { client, last };
}

describe('request bodies', () => {
  it('encodes plain values as JSON with a JSON content type', async () => {
    const { client, last } = recorder();
    await client.post('/x', { body: { a: 1 } });
    expect(last().body).toBe('{"a":1}');
    expect(last().headers.get('Content-Type')).toBe('application/json');
  });

  it.each([
    ['Blob', () => new Blob(['abc'], { type: 'text/plain' })],
    ['File-like Blob', () => new Blob(['abc'])],
    ['ArrayBuffer', () => new ArrayBuffer(4)],
    ['Uint8Array', () => new Uint8Array([1, 2, 3])],
    ['URLSearchParams', () => new URLSearchParams({ a: '1' })],
    ['FormData', () => new FormData()],
  ])('passes a %s through untouched, without a JSON content type', async (_name, make) => {
    const { client, last } = recorder();
    const body = make();
    await client.post('/x', { body });
    expect(last().body).toBe(body);
    expect(last().headers.get('Content-Type')).toBeNull();
  });

  it('sends a string as it is only when JSON encoding is switched off', async () => {
    const { client, last } = recorder();
    await client.post('/x', { body: 'plain', json: null });
    expect(last().body).toBe('plain');
    expect(last().headers.get('Content-Type')).toBeNull();
    await client.post('/x', { body: 'text' });
    expect(last().body).toBe('"text"');
  });
});

describe('query values', () => {
  it('writes a Date as an ISO instant and rejects an object', async () => {
    const { client, last } = recorder();
    await client.get('/x', {
      query: { from: new Date('2026-12-12T10:00:00.000Z'), tags: ['a', 'b'], skip: undefined },
    });
    expect(last().url).toBe('/x?from=2026-12-12T10%3A00%3A00.000Z&tags=a&tags=b');
    await expect(client.get('/x', { query: { filter: { a: 1 } } })).rejects.toThrow(TypeError);
  });
});

describe('the request method', () => {
  it('is sent in upper case, since fetch leaves a lower-case patch as it is', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(async () => new Response('{"data":1}', { status: 200 }));
    const client = createApiClient({ fetch });
    await client.request('/x', { method: 'patch', body: { a: 1 } });
    expect(fetch.mock.calls[0]?.[1]?.method).toBe('PATCH');
  });
});

describe('request headers', () => {
  it('reads `null` headers as none, as a JavaScript caller may pass them', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(
      async () => new Response('{"data":1}', { headers: { 'Content-Type': 'application/json' } }),
    );
    const none = null as unknown as HeadersInit;
    const client = createApiClient({ fetch, defaultHeaders: none });
    expect(await client.get('/x', { headers: none })).toEqual({ ok: true, value: 1 });
  });
});
