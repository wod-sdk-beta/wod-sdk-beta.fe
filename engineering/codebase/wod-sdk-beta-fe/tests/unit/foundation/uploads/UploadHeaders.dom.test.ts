import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { xhrUploadTransport, type UploadTransport } from '@src/foundation/uploads';

/** Stands in for `XMLHttpRequest`: records the headers each send carries and answers 200 after `send`. */
class FakeXhr {
  static readonly sent: FakeXhr[] = [];

  readonly headers: Record<string, string> = {};
  readonly upload = new EventTarget();
  withCredentials = false;
  status = 200;
  responseText = '{}';
  method = '';
  private readonly listeners = new Map<string, Array<() => void>>();

  open(method: string): void {
    this.method = method;
  }

  setRequestHeader(name: string, value: string): void {
    this.headers[name] = value;
  }

  addEventListener(type: string, listener: () => void): void {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }

  abort(): void {}

  send(): void {
    FakeXhr.sent.push(this);
    queueMicrotask(() => this.listeners.get('load')?.forEach((listener) => listener()));
  }
}

const file = new File(['x'], 'a.txt', { type: 'text/plain' });

function send(transport: UploadTransport, signal: AbortSignal = new AbortController().signal): Promise<unknown> {
  return transport.upload(file, { signal, onProgress: () => {} });
}

function sentHeaders(): Array<Record<string, string>> {
  return FakeXhr.sent.map((request) => request.headers);
}

function clearCookie(name: string): void {
  document.cookie = `${name}=; max-age=0; path=/`;
}

beforeEach(() => {
  FakeXhr.sent.length = 0;
  vi.stubGlobal('XMLHttpRequest', FakeXhr);
});

afterEach(() => {
  vi.unstubAllGlobals();
  clearCookie('XSRF-TOKEN');
  clearCookie('csrf');
});

describe('upload headers are read per request', () => {
  it('a header function is read for each upload', async () => {
    const values = ['a', 'b'];
    const transport = xhrUploadTransport({ url: '/up', headers: () => ({ 'X-T': values.shift() ?? '' }) });
    await send(transport);
    await send(transport);
    expect(sentHeaders().map((headers) => headers['X-T'])).toEqual(['a', 'b']);
  });

  it('an async header function is awaited before the send', async () => {
    const transport = xhrUploadTransport({ url: '/up', headers: async () => ({ 'X-T': 'later' }) });
    await send(transport);
    expect(sentHeaders()).toEqual([{ 'X-T': 'later' }]);
  });

  it('static headers still reach every upload', async () => {
    const transport = xhrUploadTransport({ url: '/up', headers: { 'X-S': 'kept' } });
    await send(transport);
    await send(transport);
    expect(sentHeaders()).toEqual([{ 'X-S': 'kept' }, { 'X-S': 'kept' }]);
  });

  it('the antiforgery cookie is read per upload', async () => {
    const transport = xhrUploadTransport({ url: '/up', antiforgery: {} });
    document.cookie = 'XSRF-TOKEN=a; path=/';
    await send(transport);
    document.cookie = 'XSRF-TOKEN=b; path=/';
    await send(transport);
    expect(sentHeaders().map((headers) => headers['X-XSRF-TOKEN'])).toEqual(['a', 'b']);
  });

  it('antiforgery honours a custom cookie, header and getToken, and sends nothing without a token', async () => {
    document.cookie = 'csrf=from-cookie; path=/';
    await send(xhrUploadTransport({ url: '/up', antiforgery: { cookieName: 'csrf', headerName: 'X-CSRF' } }));
    await send(xhrUploadTransport({ url: '/up', antiforgery: { getToken: () => 'from-fn' } }));
    await send(xhrUploadTransport({ url: '/up', antiforgery: { getToken: () => null } }));
    expect(sentHeaders()).toEqual([{ 'X-CSRF': 'from-cookie' }, { 'X-XSRF-TOKEN': 'from-fn' }, {}]);
  });

  it('antiforgery is skipped for a safe method', async () => {
    document.cookie = 'XSRF-TOKEN=a; path=/';
    await send(xhrUploadTransport({ url: '/up', method: 'GET', antiforgery: {} }));
    expect(sentHeaders()).toEqual([{}]);
  });

  it('a bearer token is read per upload', async () => {
    const tokens = ['t1', 't2'];
    const transport = xhrUploadTransport({ url: '/up', getAuthToken: () => tokens.shift() ?? null });
    await send(transport);
    await send(transport);
    expect(sentHeaders().map((headers) => headers['Authorization'])).toEqual(['Bearer t1', 'Bearer t2']);
  });

  it('an async bearer token is awaited and a null token sends no header', async () => {
    const tokens: Array<string | null> = ['t1', null];
    const transport = xhrUploadTransport({ url: '/up', getAuthToken: async () => tokens.shift() ?? null });
    await send(transport);
    await send(transport);
    expect(sentHeaders()).toEqual([{ Authorization: 'Bearer t1' }, {}]);
  });

  it('the bearer token wins over an Authorization entry in headers', async () => {
    const transport = xhrUploadTransport({
      url: '/up',
      headers: { Authorization: 'Basic static' },
      getAuthToken: () => 'fresh',
    });
    await send(transport);
    expect(sentHeaders()).toEqual([{ Authorization: 'Bearer fresh' }]);
  });

  it('a Content-Type from a header function is still ignored', async () => {
    const transport = xhrUploadTransport({
      url: '/up',
      headers: () => ({ 'Content-Type': 'application/json', 'content-type': 'text/plain', 'X-A': '1' }),
    });
    await send(transport);
    expect(Object.keys(sentHeaders()[0] ?? {}).map((name) => name.toLowerCase())).toEqual(['x-a']);
  });

  it('a Content-Type from static headers is still ignored', async () => {
    await send(xhrUploadTransport({ url: '/up', headers: { 'Content-Type': 'application/json', 'X-A': '1' } }));
    expect(sentHeaders()).toEqual([{ 'X-A': '1' }]);
  });

  it('a token read that rejects rejects the upload and sends nothing', async () => {
    const transport = xhrUploadTransport({
      url: '/up',
      getAuthToken: () => Promise.reject(new Error('no token')),
    });
    await expect(send(transport)).rejects.toThrow('no token');
    expect(FakeXhr.sent).toHaveLength(0);
  });

  it('a signal aborted while the headers are read rejects as an abort and sends nothing', async () => {
    const controller = new AbortController();
    let release!: (headers: Record<string, string>) => void;
    const transport = xhrUploadTransport({
      url: '/up',
      headers: () => new Promise<Record<string, string>>((resolve) => (release = resolve)),
    });
    const pending = send(transport, controller.signal);
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
    release({ 'X-T': 'late' });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(FakeXhr.sent).toHaveLength(0);
  });

  it('a header read that never settles does not hold an abort', async () => {
    const controller = new AbortController();
    const transport = xhrUploadTransport({ url: '/up', getAuthToken: () => new Promise<string | null>(() => {}) });
    const pending = send(transport, controller.signal);
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
  });
});
