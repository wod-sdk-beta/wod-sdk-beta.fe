import { isAbortError, isTimeoutError } from '../errors';
import { computeRetryDelay, shouldRetry, type RetryPolicy } from '../resilience';
import { ResultExtensions, type Result } from '../results';
import { AntiforgeryDefaults, AntiforgeryExtensions, type ApiAntiforgeryOptions } from './Antiforgery';
import { ApiError } from './ApiError';
import type { ApiJsonCodec } from './ApiJsonCodec';
import { ApiFailureFactory, type ApiFailure } from './ApiFailure';
import { wodEnvelope, type ResponseEnvelope } from './Envelope';
import { awaitRequest, combineRequestSignals, type RequestScope, type RequestSnapshot } from './RequestScope';

export type ApiQueryParams = Record<string, unknown>;
export type ApiDecoder<T> = (value: unknown) => Result<T, ApiFailure>;
export interface ApiRequestInit {
  readonly query?: ApiQueryParams;
  readonly body?: unknown;
  readonly signal?: AbortSignal | null;
  readonly headers?: HeadersInit;
  readonly unwrap?: boolean;
  readonly method?: string;
  /** Overrides the client's JSON codec for this request. `null` selects native JSON and sends a string as it is. */
  readonly json?: ApiJsonCodec | null;
  /** Overrides the client's response envelope for this request, e.g. `optionalEnvelope` for an optional wrapper. */
  readonly envelope?: ResponseEnvelope;
}
export interface ApiEmptyRequestInit extends ApiRequestInit {
  readonly response: 'empty';
}
export interface ApiTextRequestInit extends ApiRequestInit {
  readonly response: 'text';
}
export interface ApiBlobRequestInit extends ApiRequestInit {
  readonly response: 'blob';
}
export interface ApiArrayBufferRequestInit extends ApiRequestInit {
  readonly response: 'arrayBuffer';
}
export interface ApiJsonRequestInit<T> extends ApiRequestInit {
  readonly response?: 'json';
  readonly decode: ApiDecoder<T>;
}
/** A JSON response that may be absent: an empty body (a 204, or a 200 with nothing) is `null` and skips `decode`. */
export interface ApiOptionalJsonRequestInit<T> extends ApiRequestInit {
  readonly response: 'optionalJson';
  readonly decode: ApiDecoder<T>;
}
export interface ApiClientOptions {
  /** Prefixed to every path. Its origin, else the page's, is the only one the bearer and antiforgery headers reach. */
  readonly baseUrl?: string;
  /** Read before each attempt, retries included, and only for a request on the base origin. */
  readonly getAuthToken?: () => string | null | Promise<string | null>;
  readonly credentials?: RequestCredentials;
  /** Receives a current-session 401; when it invalidates `scope`, this request resolves cancelled. */
  readonly onUnauthorized?: (failure: ApiFailure, origin?: RequestSnapshot) => void;
  /** Explicit session lifetime; captures once before credentials, retries and response decoding. */
  readonly scope?: RequestScope;
  readonly defaultHeaders?: HeadersInit;
  readonly envelope?: ResponseEnvelope;
  readonly retry?: RetryPolicy | false;
  readonly fetch?: typeof globalThis.fetch;
  /** Overrides request/response JSON conversion, including non-success diagnostics. Native JSON is the default. */
  readonly json?: ApiJsonCodec;
  /** Echoes the antiforgery cookie on unsafe base-origin requests; a path refreshes a stale token once. */
  readonly antiforgery?: ApiAntiforgeryOptions;
}
/** Typed payloads require a decoder; an empty response must be requested explicitly. */
export interface ApiMethod {
  (path: string, init: ApiEmptyRequestInit): Promise<Result<void, ApiFailure>>;
  (path: string, init: ApiTextRequestInit): Promise<Result<string, ApiFailure>>;
  (path: string, init: ApiBlobRequestInit): Promise<Result<Blob, ApiFailure>>;
  (path: string, init: ApiArrayBufferRequestInit): Promise<Result<ArrayBuffer, ApiFailure>>;
  <T>(path: string, init: ApiOptionalJsonRequestInit<T>): Promise<Result<T | null, ApiFailure>>;
  <T>(path: string, init: ApiJsonRequestInit<T>): Promise<Result<T, ApiFailure>>;
  (path: string, init?: ApiRequestInit): Promise<Result<unknown, ApiFailure>>;
}
/** A decoded successful response together with immutable metadata at the integration edge. */
export interface ApiResponseValue<T> {
  readonly value: T;
  readonly status: number;
  readonly headers: Readonly<Record<string, string>>;
  readonly url: string;
}
/** Detailed response overloads preserve each payload type without exposing a consumed Response body. */
export interface ApiDetailedMethod {
  (path: string, init: ApiEmptyRequestInit): Promise<Result<ApiResponseValue<void>, ApiFailure>>;
  (path: string, init: ApiTextRequestInit): Promise<Result<ApiResponseValue<string>, ApiFailure>>;
  (path: string, init: ApiBlobRequestInit): Promise<Result<ApiResponseValue<Blob>, ApiFailure>>;
  (path: string, init: ApiArrayBufferRequestInit): Promise<Result<ApiResponseValue<ArrayBuffer>, ApiFailure>>;
  <T>(path: string, init: ApiOptionalJsonRequestInit<T>): Promise<Result<ApiResponseValue<T | null>, ApiFailure>>;
  <T>(path: string, init: ApiJsonRequestInit<T>): Promise<Result<ApiResponseValue<T>, ApiFailure>>;
  (path: string, init?: ApiRequestInit): Promise<Result<ApiResponseValue<unknown>, ApiFailure>>;
}
export interface ApiDetailedClient {
  readonly get: ApiDetailedMethod;
  readonly post: ApiDetailedMethod;
  readonly put: ApiDetailedMethod;
  readonly patch: ApiDetailedMethod;
  readonly delete: ApiDetailedMethod;
  readonly request: ApiDetailedMethod;
}
export interface ApiClient {
  readonly detailed: ApiDetailedClient;
  readonly get: ApiMethod;
  readonly post: ApiMethod;
  readonly put: ApiMethod;
  readonly patch: ApiMethod;
  readonly delete: ApiMethod;
  readonly request: ApiMethod;
}
interface RequestOptions extends ApiRequestInit {
  readonly response?: 'json' | 'optionalJson' | 'empty' | 'text' | 'blob' | 'arrayBuffer';
  readonly decode?: ApiDecoder<unknown>;
}
function buildQueryString(query: ApiQueryParams): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item != null) params.append(key, queryText(key, item));
    }
  }
  return params.toString();
}
/** A `Date` is an ISO instant; an object has no query form and is a caller bug. */
function queryText(key: string, item: unknown): string {
  if (item instanceof Date) return item.toISOString();
  if (typeof item === 'object') throw new TypeError(`Query parameter "${key}" must be a primitive or a Date.`);
  return String(item);
}
/** A body `fetch` sends as it is — the JSON encoder never touches it. */
function isPassthroughBody(body: unknown, rawString: boolean): boolean {
  if (typeof body === 'string') return rawString;
  return (
    (typeof FormData !== 'undefined' && body instanceof FormData) ||
    (typeof Blob !== 'undefined' && body instanceof Blob) ||
    (typeof URLSearchParams !== 'undefined' && body instanceof URLSearchParams) ||
    (typeof ReadableStream !== 'undefined' && body instanceof ReadableStream) ||
    body instanceof ArrayBuffer ||
    ArrayBuffer.isView(body)
  );
}
function interruption(signal?: AbortSignal | null, error?: unknown): ApiFailure | undefined {
  if (isTimeoutError(error) || (signal?.aborted && isTimeoutError(signal.reason)))
    return ApiFailureFactory.create('timeout');
  if (signal?.aborted || isAbortError(error)) return ApiFailureFactory.create('cancelled');
  return undefined;
}
/** Wakes immediately on cancellation; the request loop returns its typed outcome. */
function wait(ms: number, signal?: AbortSignal | null): Promise<void> {
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve();
      return;
    }
    const finish = (): void => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', finish);
      resolve();
    };
    const timer = setTimeout(finish, ms);
    signal?.addEventListener('abort', finish, { once: true });
  });
}
/** The origin credentials may reach: the absolute `baseUrl`'s, else the page's, else `undefined` (none known). */
function homeOrigin(baseUrl: string): string | undefined {
  const known = (origin: string | undefined): string | undefined => (origin && origin !== 'null' ? origin : undefined);
  try {
    return known(new URL(baseUrl).origin);
  } catch {
    return known(typeof location === 'undefined' ? undefined : location.origin);
  }
}
/** Stands in for the home origin when none is known, so only a relative URL resolves back onto it. */
const RelativeBase = 'http://relative.invalid';
/**
 * Whether a request URL stays on the home origin, as the URL parser reads it. A relative URL does; an absolute,
 * protocol-relative or backslash-separated one does only when its origin matches, never when no home origin is known.
 */
function isHomeOrigin(url: string, home: string | undefined): boolean {
  const base = home ?? RelativeBase;
  try {
    return new URL(url, base).origin === new URL(base).origin;
  } catch {
    return false;
  }
}
/** The longest delay a timer holds; a longer one fires at once. */
const MaxTimerMs = 2 ** 31 - 1;
/** Reads a `Retry-After` value (seconds or an HTTP date) as milliseconds from `now`; `undefined` when unreadable. */
function retryAfterMs(value: string | undefined, now: number): number | undefined {
  const text = value?.trim();
  if (!text) return undefined;
  if (/^\d+$/.test(text)) return Number(text) * 1000;
  // `Date.parse` also reads "-5" or "1.5" as a date, so only a weekday-led date with a clock time is one.
  if (!/^[A-Za-z]{3,9},?\s.*\d{2}:\d{2}:\d{2}/.test(text)) return undefined;
  const at = Date.parse(/(?:GMT|UTC|Z|[+-]\d{4})$/i.test(text) ? text : `${text} GMT`);
  return Number.isNaN(at) ? undefined : Math.max(0, at - now);
}
/** Returns expected transport/protocol failures; application decoder bugs still throw. */
export function createApiClient(options: ApiClientOptions = {}): ApiClient {
  const {
    baseUrl = '',
    getAuthToken,
    credentials,
    defaultHeaders,
    envelope = wodEnvelope,
    retry = false,
    antiforgery,
  } = options;
  /** Reads the antiforgery refresh path once, so a stale token is replaced before the one retry. */
  const refreshAntiforgery = async (signal: AbortSignal): Promise<void> => {
    if (!antiforgery?.refreshPath) return;
    try {
      await awaitRequest(
        () =>
          (options.fetch ?? globalThis.fetch)(`${baseUrl}${antiforgery.refreshPath}`, {
            method: 'GET',
            cache: 'no-store',
            signal,
            ...(credentials !== undefined ? { credentials } : {}),
          }),
        signal,
      );
    } catch {
      // The retry reports the outcome; a failed refresh leaves the rejection to surface.
    }
  };
  const attemptOnce = async (
    url: string,
    init: RequestOptions,
    body: BodyInit | undefined,
    hasJsonBody: boolean,
    json: ApiJsonCodec | undefined,
    token: string | null,
    sameOrigin: boolean,
  ): Promise<Result<ApiResponseValue<unknown>, ApiFailure>> => {
    const cancelled = interruption(init.signal);
    if (cancelled) return ResultExtensions.fail(cancelled);
    const headers = new Headers({
      Accept: init.response === undefined || init.response === 'json' ? 'application/json' : '*/*',
    });
    if (hasJsonBody) headers.set('Content-Type', 'application/json');
    if (defaultHeaders) new Headers(defaultHeaders).forEach((value, key) => headers.set(key, value));
    if (token != null) headers.set('Authorization', `Bearer ${token}`);
    if (sameOrigin && antiforgery && AntiforgeryExtensions.isUnsafe(init.method)) {
      const xsrf = antiforgery.getToken
        ? antiforgery.getToken()
        : AntiforgeryExtensions.readToken(antiforgery.cookieName ?? AntiforgeryDefaults.cookieName);
      if (xsrf != null) headers.set(antiforgery.headerName ?? AntiforgeryDefaults.headerName, xsrf);
    }
    if (init.headers) new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    let response: Response;
    try {
      response = await awaitRequest(
        () =>
          (options.fetch ?? globalThis.fetch)(url, {
            method: init.method ?? 'GET',
            headers,
            signal: init.signal ?? null,
            ...(credentials !== undefined ? { credentials } : {}),
            ...(body !== undefined ? { body } : {}),
          }),
        init.signal,
      );
    } catch (error) {
      return ResultExtensions.fail(interruption(init.signal, error) ?? ApiFailureFactory.create('transport'));
    }
    const success = (value: unknown): Result<ApiResponseValue<unknown>, ApiFailure> =>
      ResultExtensions.ok({
        value,
        status: response.status,
        headers: Object.freeze(Object.fromEntries(response.headers)),
        url: response.url,
      });
    if (!response.ok) {
      let diagnostics: unknown;
      let diagnosticText = '';
      try {
        diagnosticText = await awaitRequest(() => response.text(), init.signal);
      } catch (error) {
        const aborted = interruption(init.signal, error);
        if (aborted) return ResultExtensions.fail(aborted);
        // Reading optional diagnostics must not hide the HTTP status.
      }
      if (diagnosticText !== '') {
        if (json) {
          const decoded = json.parse(diagnosticText);
          if (decoded.ok) diagnostics = decoded.value;
        } else {
          try {
            diagnostics = JSON.parse(diagnosticText);
          } catch {
            /* Malformed optional diagnostics do not change the HTTP failure. */
          }
        }
      }
      const aborted = interruption(init.signal);
      return ResultExtensions.fail(aborted ?? (init.envelope ?? envelope).toFailure(diagnostics, response));
    }
    if (init.response === 'blob' || init.response === 'arrayBuffer') {
      try {
        const value = await awaitRequest<Blob | ArrayBuffer>(
          () => (init.response === 'blob' ? response.blob() : response.arrayBuffer()),
          init.signal,
        );
        const aborted = interruption(init.signal);
        return aborted ? ResultExtensions.fail(aborted) : success(value);
      } catch (error) {
        return ResultExtensions.fail(
          interruption(init.signal, error) ?? ApiFailureFactory.create('transport', response),
        );
      }
    }
    let text: string;
    try {
      text = await awaitRequest(() => response.text(), init.signal);
    } catch (error) {
      return ResultExtensions.fail(interruption(init.signal, error) ?? ApiFailureFactory.create('transport', response));
    }
    const aborted = interruption(init.signal);
    if (aborted) return ResultExtensions.fail(aborted);
    if (init.response === 'empty')
      return text === '' ? success(undefined) : ResultExtensions.fail(ApiFailureFactory.create('protocol', response));
    if (init.response === 'text') return success(text);
    if (init.response === 'optionalJson' && text === '') return success(null);
    if (text === '' || !/^application\/(?:[\w.-]+\+)?json(?:;|$)/i.test(response.headers.get('Content-Type') ?? ''))
      return ResultExtensions.fail(ApiFailureFactory.create('protocol', response));
    let parsed: unknown;
    if (json) {
      const decoded = json.parse(text);
      const interrupted = interruption(init.signal);
      if (interrupted) return ResultExtensions.fail(interrupted);
      if (!decoded.ok) return ResultExtensions.fail(ApiFailureFactory.create('protocol', response));
      parsed = decoded.value;
    } else {
      try {
        parsed = JSON.parse(text);
      } catch {
        return ResultExtensions.fail(ApiFailureFactory.create('protocol', response));
      }
    }
    const payload =
      init.unwrap === false ? ResultExtensions.ok(parsed) : (init.envelope ?? envelope).unwrap(parsed, response);
    if (!payload.ok) return payload;
    const decoded = init.decode ? init.decode(payload.value) : payload;
    const interrupted = interruption(init.signal);
    return interrupted ? ResultExtensions.fail(interrupted) : decoded.ok ? success(decoded.value) : decoded;
  };
  /** Sends one attempt and tags its failure with the endpoint, so a report or log names it without the transport. */
  const attempt = async (
    url: string,
    init: RequestOptions,
    body: BodyInit | undefined,
    hasJsonBody: boolean,
    json: ApiJsonCodec | undefined,
    token: string | null,
    sameOrigin: boolean,
  ): Promise<Result<ApiResponseValue<unknown>, ApiFailure>> => {
    const result = await attemptOnce(url, init, body, hasJsonBody, json, token, sameOrigin);
    if (result.ok) return result;
    const request = { method: (init.method ?? 'GET').toUpperCase(), url: url.split(/[?#]/u)[0] ?? url };
    return ResultExtensions.fail({ ...result.failure, request });
  };
  const execute = async (
    path: string,
    requested: RequestOptions,
  ): Promise<Result<ApiResponseValue<unknown>, ApiFailure>> => {
    const origin = options.scope?.capture();
    const combined = combineRequestSignals(requested.signal, origin?.signal);
    const init = { ...requested, signal: combined.signal };
    try {
      const cancelled = interruption(init.signal);
      if (cancelled) return ResultExtensions.fail(cancelled);
      const query = init.query ? buildQueryString(init.query) : '';
      const url = `${baseUrl}${path}${query ? (path.includes('?') ? '&' : '?') + query : ''}`;
      const json = init.json === undefined ? options.json : (init.json ?? undefined);
      const passthrough = init.body !== undefined && isPassthroughBody(init.body, init.json === null);
      const isJsonBody = init.body !== undefined && !passthrough;
      let body: BodyInit | undefined;
      if (passthrough) body = init.body as BodyInit;
      else if (isJsonBody && json) {
        const encoded = json.stringify(init.body);
        const interrupted = interruption(init.signal);
        if (interrupted) return ResultExtensions.fail(interrupted);
        if (!encoded.ok) return ResultExtensions.fail(ApiFailureFactory.create('validation'));
        body = encoded.value;
      } else if (isJsonBody) body = JSON.stringify(init.body);
      // Credentials go only where the request stays on the home origin; a server-supplied absolute URL is sent bare.
      const sameOrigin = isHomeOrigin(url, homeOrigin(baseUrl));
      let retries = 0;
      let previousDelayMs = 0;
      let refreshedAntiforgery = false;
      for (;;) {
        // Read per attempt: a retry after a long backoff must not send a token that expired meanwhile.
        let token: string | null = null;
        try {
          if (sameOrigin && getAuthToken) token = await awaitRequest(getAuthToken, init.signal);
        } catch (error) {
          const aborted = interruption(init.signal, error);
          if (aborted) return ResultExtensions.fail(aborted);
          throw error;
        }
        const result = await attempt(url, init, body, isJsonBody, json, token, sameOrigin);
        const aborted = interruption(init.signal);
        if (aborted) return ResultExtensions.fail(aborted);
        if (result.ok) return result;
        const failure = result.failure;
        if (
          antiforgery?.refreshPath &&
          !refreshedAntiforgery &&
          AntiforgeryExtensions.isUnsafe(init.method) &&
          (antiforgery.isRejection ?? AntiforgeryExtensions.isRejection)(failure)
        ) {
          refreshedAntiforgery = true;
          await refreshAntiforgery(init.signal);
          const interrupted = interruption(init.signal);
          if (interrupted) return ResultExtensions.fail(interrupted);
          continue;
        }
        const retryable = failure.code === 'http' || failure.code === 'transport';
        const idempotent = ['GET', 'HEAD', 'OPTIONS'].includes((init.method ?? 'GET').toUpperCase());
        if (retry !== false && retryable && idempotent && shouldRetry(retry, retries, failure.status)) {
          const attemptNumber = retries + 1;
          // A server's own wait (429, 503) replaces the computed backoff; the policy's cap still bounds it.
          const advised =
            failure.status === 429 || failure.status === 503
              ? retryAfterMs(failure.headers['retry-after'], Date.now())
              : undefined;
          const delayMs =
            advised === undefined
              ? computeRetryDelay(retry, attemptNumber, previousDelayMs)
              : Math.min(advised, retry.maxDelayMs ?? Infinity, MaxTimerMs);
          retry.onRetry?.({ attempt: attemptNumber, error: new ApiError(failure), status: failure.status, delayMs });
          await wait(delayMs, init.signal);
          retries = attemptNumber;
          previousDelayMs = delayMs;
          continue;
        }
        if (failure.status === 401 && (!origin || origin.isCurrent())) {
          options.onUnauthorized?.(failure, origin);
          // A 401 that ended its own session resolves cancelled, like every other request of that session.
          const ended = interruption(init.signal);
          if (ended) return ResultExtensions.fail(ended);
        }
        return result;
      }
    } finally {
      combined.dispose();
    }
  };
  const detailedMethod = (verb?: string): ApiDetailedMethod => {
    const send = (path: string, init: RequestOptions = {}) => execute(path, verb ? { ...init, method: verb } : init);
    return send as ApiDetailedMethod;
  };
  const method = (verb?: string): ApiMethod => {
    function send(path: string, init: ApiEmptyRequestInit): Promise<Result<void, ApiFailure>>;
    function send(path: string, init: ApiTextRequestInit): Promise<Result<string, ApiFailure>>;
    function send(path: string, init: ApiBlobRequestInit): Promise<Result<Blob, ApiFailure>>;
    function send(path: string, init: ApiArrayBufferRequestInit): Promise<Result<ArrayBuffer, ApiFailure>>;
    function send<T>(path: string, init: ApiOptionalJsonRequestInit<T>): Promise<Result<T | null, ApiFailure>>;
    function send<T>(path: string, init: ApiJsonRequestInit<T>): Promise<Result<T, ApiFailure>>;
    function send(path: string, init?: ApiRequestInit): Promise<Result<unknown, ApiFailure>>;
    function send(path: string, init: RequestOptions = {}): Promise<Result<unknown, ApiFailure>> {
      return execute(path, verb ? { ...init, method: verb } : init).then((result) =>
        result.ok ? ResultExtensions.ok(result.value.value) : result,
      );
    }
    return send;
  };
  return {
    detailed: {
      request: detailedMethod(),
      get: detailedMethod('GET'),
      post: detailedMethod('POST'),
      put: detailedMethod('PUT'),
      patch: detailedMethod('PATCH'),
      delete: detailedMethod('DELETE'),
    },
    request: method(),
    get: method('GET'),
    post: method('POST'),
    put: method('PUT'),
    patch: method('PATCH'),
    delete: method('DELETE'),
  };
}
