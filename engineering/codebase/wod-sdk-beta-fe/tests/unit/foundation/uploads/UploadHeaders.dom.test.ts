import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AbortError } from '@src/foundation/async/Abort';
import { BackoffStrategy } from '@src/foundation/resilience';
import { createUploadQueue, UploadStatus, xhrUploadTransport, type UploadTransport } from '@src/foundation/uploads';

/** Stands in for `XMLHttpRequest`: records what each send carries and answers with the next queued status (200). */
class FakeXhr {
  static readonly sent: Array<FakeXhr> = [];
  static readonly statuses: Array<number> = [];

  readonly headers: Record<string, string> = {};
  readonly upload = new EventTarget();
  withCredentials = false;
  status = 200;
  responseText = '{}';
  method = '';
  url = '';
  private readonly listeners = new Map<string, Array<() => void>>();

  open(method: string, url: string): void {
    this.method = method;
    this.url = url;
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
    this.status = FakeXhr.statuses.shift() ?? 200;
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
  FakeXhr.statuses.length = 0;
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

describe('a cancelled upload', () => {
  it('rejects with the shared AbortError', async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(send(xhrUploadTransport({ url: '/up' }), controller.signal)).rejects.toBeInstanceOf(AbortError);
  });
});

describe('the header merge', () => {
  // Guards: green on the current code, red only under a mutation of the merge (the P6 check's M17, M18, M21).
  it('a lower-case authorization entry in headers is replaced by the bearer token', async () => {
    const transport = xhrUploadTransport({
      url: '/up',
      headers: { authorization: 'Basic static' },
      getAuthToken: () => 'fresh',
    });
    await send(transport);
    expect(sentHeaders()).toEqual([{ Authorization: 'Bearer fresh' }]);
  });

  it('the antiforgery token wins over a headers entry of the same name', async () => {
    document.cookie = 'XSRF-TOKEN=fresh; path=/';
    const transport = xhrUploadTransport({ url: '/up', headers: { 'x-xsrf-token': 'stale' }, antiforgery: {} });
    await send(transport);
    expect(sentHeaders()).toEqual([{ 'X-XSRF-TOKEN': 'fresh' }]);
  });

  it('withCredentials defaults to false and follows the option on the home origin', async () => {
    await send(xhrUploadTransport({ url: '/up' }));
    await send(xhrUploadTransport({ url: '/up', withCredentials: true }));
    await send(xhrUploadTransport({ url: '/up', withCredentials: false }));
    expect(FakeXhr.sent.map((request) => request.withCredentials)).toEqual([false, true, false]);
  });
});

describe('a queue retry re-reads the headers', () => {
  const retry = { maxRetries: 1, backoff: BackoffStrategy.Constant, baseDelayMs: 0 };

  async function settled(queue: ReturnType<typeof createUploadQueue>, id: string) {
    await vi.waitFor(() => expect(queue.get(id)?.status).toBe(UploadStatus.Succeeded));
    return queue.get(id);
  }

  // Guard: the transport reads per upload() call and the queue calls it once per attempt.
  it('a queue retry after a 503 reads the bearer token again', async () => {
    const tokens = ['t1', 't2'];
    FakeXhr.statuses.push(503, 200);
    const queue = createUploadQueue({
      transport: xhrUploadTransport({ url: '/up', getAuthToken: () => tokens.shift() ?? null }),
      retry,
    });
    const [id = ''] = queue.add(file);
    const item = await settled(queue, id);
    expect(item?.attempt).toBe(2);
    expect(sentHeaders().map((headers) => headers['Authorization'])).toEqual(['Bearer t1', 'Bearer t2']);
  });

  it('an upload whose token read rejects is retried as status 0', async () => {
    const getAuthToken = vi
      .fn<() => Promise<string | null>>()
      .mockRejectedValueOnce(new Error('no token'))
      .mockResolvedValueOnce('t2');
    const onRetry = vi.fn();
    const queue = createUploadQueue({
      transport: xhrUploadTransport({ url: '/up', getAuthToken }),
      retry: { ...retry, onRetry },
    });
    const [id = ''] = queue.add(file);
    const item = await settled(queue, id);
    expect(item?.attempt).toBe(2);
    expect(onRetry).toHaveBeenCalledWith(expect.objectContaining({ attempt: 1, status: 0 }));
    expect(sentHeaders()).toEqual([{ Authorization: 'Bearer t2' }]);
  });
});

describe('credentials stay on the home origin', () => {
  const presigned = 'https://bucket.s3.example/k?sig=1';

  beforeEach(() => vi.stubGlobal('location', { origin: 'https://app.example' }));

  function spies() {
    return { getAuthToken: vi.fn(() => 't'), getToken: vi.fn(() => 'x') };
  }

  it('an absolute other-origin url gets no Authorization header and never reads the bearer token', async () => {
    const { getAuthToken } = spies();
    await send(xhrUploadTransport({ url: presigned, getAuthToken }));
    expect(FakeXhr.sent[0]?.url).toBe(presigned);
    expect(sentHeaders()).toEqual([{}]);
    expect(getAuthToken).not.toHaveBeenCalled();
  });

  it('an absolute other-origin url gets no antiforgery header and reads neither the cookie nor getToken', async () => {
    document.cookie = 'XSRF-TOKEN=from-cookie; path=/';
    const { getToken } = spies();
    await send(xhrUploadTransport({ url: presigned, antiforgery: {} }));
    await send(xhrUploadTransport({ url: presigned, antiforgery: { getToken } }));
    expect(sentHeaders()).toEqual([{}, {}]);
    expect(getToken).not.toHaveBeenCalled();
  });

  it('an absolute other-origin url is sent with withCredentials false when the caller asked for true', async () => {
    await send(xhrUploadTransport({ url: presigned, withCredentials: true }));
    expect(FakeXhr.sent.map((request) => request.withCredentials)).toEqual([false]);
  });

  // Guard: green on the current code. The caller's own headers go out as given, like http's `defaultHeaders`.
  it('an other-origin url keeps the static and function headers of the caller', async () => {
    await send(xhrUploadTransport({ url: presigned, headers: { 'X-Static': 's' } }));
    await send(xhrUploadTransport({ url: presigned, headers: async () => ({ 'X-Fn': 'f' }) }));
    expect(sentHeaders()).toEqual([{ 'X-Static': 's' }, { 'X-Fn': 'f' }]);
  });

  // Guard: green on the current code; red only under a mutation that reads the cookie before the origin check.
  it('the antiforgery cookie is not read for an other-origin url', async () => {
    document.cookie = 'XSRF-TOKEN=from-cookie; path=/';
    const cookieRead = vi.spyOn(document, 'cookie', 'get');
    try {
      await send(xhrUploadTransport({ url: presigned, antiforgery: {} }));
      expect(cookieRead).not.toHaveBeenCalled();
      expect(sentHeaders()).toEqual([{}]);
    } finally {
      cookieRead.mockRestore();
    }
  });

  // Guard: the caller's own Authorization goes out as given; only the SDK's tokens are withheld off the home origin.
  it('a caller Authorization entry in headers is sent as given to an other-origin url', async () => {
    const { getAuthToken } = spies();
    await send(xhrUploadTransport({ url: presigned, headers: { Authorization: 'Basic caller' }, getAuthToken }));
    expect(sentHeaders()).toEqual([{ Authorization: 'Basic caller' }]);
    expect(getAuthToken).not.toHaveBeenCalled();
  });

  it.each([
    ['a protocol-relative url', '//bucket.s3.example/k'],
    ['the same host on another port', 'https://app.example:8443/up'],
    ['the same host on another scheme', 'http://app.example/up'],
  ])('%s is off the home origin: no bearer, no antiforgery header, no cookies', async (_name, url) => {
    const { getAuthToken, getToken } = spies();
    await send(xhrUploadTransport({ url, getAuthToken, antiforgery: { getToken }, withCredentials: true }));
    expect(sentHeaders()).toEqual([{}]);
    expect(getAuthToken).not.toHaveBeenCalled();
    expect(getToken).not.toHaveBeenCalled();
    expect(FakeXhr.sent[0]?.withCredentials).toBe(false);
  });

  it.each([
    ['a relative url', '/up'],
    ['an absolute url on the page origin', 'https://app.example/up'],
    ['the page origin with its default port written out', 'https://app.example:443/up'],
  ])('%s is home: bearer, antiforgery header and withCredentials as set', async (_name, url) => {
    const { getAuthToken, getToken } = spies();
    await send(xhrUploadTransport({ url, getAuthToken, antiforgery: { getToken }, withCredentials: true }));
    expect(sentHeaders()).toEqual([{ Authorization: 'Bearer t', 'X-XSRF-TOKEN': 'x' }]);
    expect(FakeXhr.sent[0]?.withCredentials).toBe(true);
  });

  it('a baseUrl makes the API origin home from a page on another origin', async () => {
    const { getAuthToken, getToken } = spies();
    await send(
      xhrUploadTransport({
        url: 'https://api.example/upload',
        baseUrl: 'https://api.example',
        getAuthToken,
        antiforgery: { getToken },
        withCredentials: true,
      }),
    );
    expect(sentHeaders()).toEqual([{ Authorization: 'Bearer t', 'X-XSRF-TOKEN': 'x' }]);
    expect(FakeXhr.sent[0]?.withCredentials).toBe(true);
  });

  it('a baseUrl replaces the page as home: the page origin is then off the home origin', async () => {
    const { getAuthToken } = spies();
    await send(
      xhrUploadTransport({
        url: 'https://app.example/upload',
        baseUrl: 'https://api.example',
        getAuthToken,
        withCredentials: true,
      }),
    );
    expect(sentHeaders()).toEqual([{}]);
    expect(getAuthToken).not.toHaveBeenCalled();
    expect(FakeXhr.sent[0]?.withCredentials).toBe(false);
  });

  it('a relative baseUrl leaves the page origin as home', async () => {
    const { getAuthToken } = spies();
    await send(xhrUploadTransport({ url: 'https://app.example/upload', baseUrl: '/api', getAuthToken }));
    expect(sentHeaders()).toEqual([{ Authorization: 'Bearer t' }]);
  });

  it('with an opaque page origin only a relative url is home', async () => {
    vi.stubGlobal('location', { origin: 'null' });
    const { getAuthToken } = spies();
    await send(xhrUploadTransport({ url: 'https://app.example/up', getAuthToken, withCredentials: true }));
    await send(xhrUploadTransport({ url: '/up', getAuthToken }));
    expect(sentHeaders()).toEqual([{}, { Authorization: 'Bearer t' }]);
    expect(FakeXhr.sent[0]?.withCredentials).toBe(false);
    expect(getAuthToken).toHaveBeenCalledTimes(1);
  });
});
