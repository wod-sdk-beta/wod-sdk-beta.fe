import { describe, expect, it } from 'vitest';
import { createApiClient } from '@src/foundation/http';
import { createFakeFetch, problemResponse } from '@src/testing';

const ok = (data: unknown) => () => Response.json(data);

describe('createFakeFetch', () => {
  it('answers by method and path, under a base path, and records what it was asked', async () => {
    const { fetch, requests } = createFakeFetch(
      { 'GET /users': ok([1]), 'POST /users': ({ body }) => Response.json(body, { status: 201 }) },
      { basePath: '/api' },
    );

    await expect(fetch('/api/users?page=2').then((response) => response.json())).resolves.toEqual([1]);
    const created = await fetch('https://example.test/api/users', {
      method: 'post',
      headers: { 'X-Trace': 'a' },
      body: JSON.stringify({ name: 'Ann' }),
    });

    expect([created.status, await created.json()]).toEqual([201, { name: 'Ann' }]);
    expect(requests.map(({ method, url }) => `${method} ${url.pathname}${url.search}`)).toEqual([
      'GET /api/users?page=2',
      'POST /api/users',
    ]);
    expect([requests[1]!.headers.get('x-trace'), requests[0]!.body]).toEqual(['a', undefined]);
  });

  it('answers in order, repeating the last with a body that can be read again', async () => {
    const { fetch } = createFakeFetch([Response.json(1), Response.json(2)]);
    const read = () => fetch('/any').then((response) => response.json());

    expect([await read(), await read(), await read()]).toEqual([1, 2, 2]);
  });

  it('answers what it has no answer for with a problem', async () => {
    const response = await createFakeFetch({}).fetch('/missing', { method: 'DELETE' });

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toMatchObject({ detail: 'No answer for DELETE /missing' });
    expect((await createFakeFetch([]).fetch('/x')).status).toBe(404);
  });

  it('keeps a body that is not JSON as it was sent, and reads one from a Request', async () => {
    const { fetch, requests } = createFakeFetch([Response.json(null)]);
    const form = new FormData();

    await fetch('/a', { method: 'POST', body: 'plain' });
    await fetch('/b', { method: 'POST', body: form });
    await fetch(new Request('https://example.test/c', { method: 'PUT', body: '{"a":1}' }));

    expect(requests.map(({ body }) => body)).toEqual(['plain', form, { a: 1 }]);
    expect(requests[2]!.method).toBe('PUT');
  });

  it('rejects an aborted request, before and while it is answered', async () => {
    const { fetch } = createFakeFetch({ 'GET /slow': () => new Promise<Response>(() => undefined) });
    const controller = new AbortController();
    const pending = fetch('/slow', { signal: controller.signal });
    controller.abort();

    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
    await expect(fetch('/slow', { signal: controller.signal })).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('drives the API client', async () => {
    const { fetch, requests } = createFakeFetch({
      'GET /users/1': Response.json({ data: { id: 1 } }),
      'GET /users/2': problemResponse(409, 'Taken', { headers: { 'Retry-After': '5' } }),
    });
    const api = createApiClient({ baseUrl: 'https://example.test', fetch });

    await expect(api.get('/users/1')).resolves.toMatchObject({ ok: true, value: { id: 1 } });
    await expect(api.get('/users/2')).resolves.toMatchObject({
      ok: false,
      failure: { status: 409, problem: { detail: 'Taken' } },
    });
    expect(requests).toHaveLength(2);
  });
});
