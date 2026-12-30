import { combineSignals } from '../async/CombineSignals';
import { MaxTimerMs, sleep } from '../async/Sleep';
import { isAbortError, isTimeoutError } from '../errors';
import { computeRetryDelay, shouldRetry, type RetryPolicy } from '../resilience';
import type { Result } from '../results';
import { fail, ok } from '../results/ResultExtensions';
import { AntiforgeryDefaults, AntiforgeryExtensions, type ApiAntiforgeryOptions } from './Antiforgery';
import { ApiError } from './ApiError';
import type { ApiJsonCodec } from './ApiJsonCodec';
import { ApiFailureCode, ApiFailureFactory, type ApiFailure } from './ApiFailure';
import { ApiResponseKind } from './ApiResponseKind';
import { isHomeOrigin } from './HomeOrigin';
import { HttpMethod } from './HttpMethod';
import { HttpStatus } from './HttpStatus';
import { joinUrl } from './JoinUrl';
import { readRetryAfterMs } from './RetryAfter';
import { wodEnvelope, type ResponseEnvelope } from './Envelope';
import { awaitRequest, type RequestScope, type RequestSnapshot } from './RequestScope';

/** Defines query parameters; an array repeats its name and `null` or `undefined` is left out. */
export type ApiQueryParams = Record<string, unknown>;

/** Defines the decoder of a response value into its expected type. */
export type ApiDecoder<T> = (value: unknown) => Result<T, ApiFailure>;

/** Defines the options of one request. */
export interface ApiRequestInit {
  /** The query parameters appended to the path. */
  readonly query?: ApiQueryParams;
  /** The body, encoded as JSON unless `fetch` takes it as it is. */
  readonly body?: unknown;
  /** Cancels the request. */
  readonly signal?: AbortSignal | null;
  /** Headers set over the client's own. */
  readonly headers?: HeadersInit;
  /** Opens the response envelope; `false` keeps the whole body. */
  readonly unwrap?: boolean;
  /** The HTTP method of `request`. */
  readonly method?: string;
  /** Overrides the client's JSON codec for this request. `null` selects native JSON and sends a string as it is. */
  readonly json?: ApiJsonCodec | null;
  /** Overrides the client's response envelope for this request, e.g. `optionalEnvelope` for an optional wrapper. */
  readonly envelope?: ResponseEnvelope;
}

/** Defines a request whose answer must be empty. */
export interface ApiEmptyRequestInit extends ApiRequestInit {
  /** Selects the empty answer. */
  readonly response: typeof ApiResponseKind.Empty;
}

/** Defines a request read as text. */
export interface ApiTextRequestInit extends ApiRequestInit {
  /** Selects the text answer. */
  readonly response: typeof ApiResponseKind.Text;
}

/** Defines a request read as a `Blob`. */
export interface ApiBlobRequestInit extends ApiRequestInit {
  /** Selects the binary answer. */
  readonly response: typeof ApiResponseKind.Blob;
}

/** Defines a request read as raw bytes. */
export interface ApiArrayBufferRequestInit extends ApiRequestInit {
  /** Selects the byte answer. */
  readonly response: typeof ApiResponseKind.ArrayBuffer;
}

/** Defines a request whose JSON answer is decoded, the default kind. */
export interface ApiJsonRequestInit<T> extends ApiRequestInit {
  /** Selects the JSON answer. */
  readonly response?: typeof ApiResponseKind.Json;
  /** Turns the payload into the expected value. */
  readonly decode: ApiDecoder<T>;
}
/** A JSON response that may be absent: an empty body (a 204, or a 200 with nothing) is `null` and skips `decode`. */
export interface ApiOptionalJsonRequestInit<T> extends ApiRequestInit {
  /** Selects the optional JSON answer. */
  readonly response: typeof ApiResponseKind.OptionalJson;
  /** Turns a present payload into the expected value. */
  readonly decode: ApiDecoder<T>;
}

/** Defines the options of an API client. */
export interface ApiClientOptions {
  /** Prefixed to every path, never doubling a slash. Only its origin, else the page's, gets the credential headers. */
  readonly baseUrl?: string;
  /** Read before each attempt, retries included, and only for a request on the base origin. */
  readonly getAuthToken?: () => string | null | Promise<string | null>;
  /** The `fetch` credentials mode; `include` applies on the base origin only. */
  readonly credentials?: RequestCredentials;
  /** Receives a current-session 401; when it invalidates `scope`, this request resolves cancelled. */
  readonly onUnauthorized?: (failure: ApiFailure, origin?: RequestSnapshot) => void;
  /** Explicit session lifetime; captures once before credentials, retries and response decoding. */
  readonly scope?: RequestScope;
  /** Headers of every request. */
  readonly defaultHeaders?: HeadersInit;
  /** How success and failure bodies are read; `wodEnvelope` by default. */
  readonly envelope?: ResponseEnvelope;
  /** Retries of idempotent requests; off by default. */
  readonly retry?: RetryPolicy | false;
  /** The `fetch` to call, the global one by default. */
  readonly fetch?: typeof globalThis.fetch;
  /** Overrides request/response JSON conversion, including non-success diagnostics. Native JSON is the default. */
  readonly json?: ApiJsonCodec;
  /** Echoes the antiforgery cookie on unsafe base-origin requests; a path refreshes a stale token once. */
  readonly antiforgery?: ApiAntiforgeryOptions;
}

/** Defines a request method: a typed payload needs a decoder, and an empty answer is asked for by name. */
export interface ApiMethod {
  (path: string, init: ApiEmptyRequestInit): Promise<Result<void, ApiFailure>>;
  (path: string, init: ApiTextRequestInit): Promise<Result<string, ApiFailure>>;
  (path: string, init: ApiBlobRequestInit): Promise<Result<Blob, ApiFailure>>;
  (path: string, init: ApiArrayBufferRequestInit): Promise<Result<ArrayBuffer, ApiFailure>>;
  <T>(path: string, init: ApiOptionalJsonRequestInit<T>): Promise<Result<T | null, ApiFailure>>;
  <T>(path: string, init: ApiJsonRequestInit<T>): Promise<Result<T, ApiFailure>>;
  (path: string, init?: ApiRequestInit): Promise<Result<unknown, ApiFailure>>;
}

/** Defines a decoded response with its transport metadata. */
export interface ApiResponseValue<T> {
  /** The decoded value. */
  readonly value: T;
  /** The HTTP status. */
  readonly status: number;
  /** The response headers. */
  readonly headers: Readonly<Record<string, string>>;
  /** The final URL. */
  readonly url: string;
}

/** Defines a request method that also returns the response metadata. */
export interface ApiDetailedMethod {
  (path: string, init: ApiEmptyRequestInit): Promise<Result<ApiResponseValue<void>, ApiFailure>>;
  (path: string, init: ApiTextRequestInit): Promise<Result<ApiResponseValue<string>, ApiFailure>>;
  (path: string, init: ApiBlobRequestInit): Promise<Result<ApiResponseValue<Blob>, ApiFailure>>;
  (path: string, init: ApiArrayBufferRequestInit): Promise<Result<ApiResponseValue<ArrayBuffer>, ApiFailure>>;
  <T>(path: string, init: ApiOptionalJsonRequestInit<T>): Promise<Result<ApiResponseValue<T | null>, ApiFailure>>;
  <T>(path: string, init: ApiJsonRequestInit<T>): Promise<Result<ApiResponseValue<T>, ApiFailure>>;
  (path: string, init?: ApiRequestInit): Promise<Result<ApiResponseValue<unknown>, ApiFailure>>;
}

/** Defines the request methods that return response metadata. */
export interface ApiDetailedClient {
  readonly get: ApiDetailedMethod;
  readonly post: ApiDetailedMethod;
  readonly put: ApiDetailedMethod;
  readonly patch: ApiDetailedMethod;
  readonly delete: ApiDetailedMethod;
  readonly request: ApiDetailedMethod;
}

/** Defines an API client: one method per verb. */
export interface ApiClient {
  /** The methods that also return response metadata. */
  readonly detailed: ApiDetailedClient;
  readonly get: ApiMethod;
  readonly post: ApiMethod;
  readonly put: ApiMethod;
  readonly patch: ApiMethod;
  readonly delete: ApiMethod;
  readonly request: ApiMethod;
}

/** The options of every overload in one shape. */
interface RequestOptions extends ApiRequestInit {
  readonly response?: ApiResponseKind;
  readonly decode?: ApiDecoder<unknown>;
}

/** The outcome of one request, before a plain method drops the metadata. */
type RequestOutcome = Result<ApiResponseValue<unknown>, ApiFailure>;

/** Defines a request ready to send: the caller's options with every default resolved. */
interface PreparedRequest extends RequestOptions {
  /** The full URL, query included. */
  readonly url: string;
  /** The upper case HTTP method. */
  readonly method: string;
  /** The encoded body, `undefined` without one. */
  readonly body: BodyInit | undefined;
  /** Whether the client wrote the body as JSON. */
  readonly hasJsonBody: boolean;
  /** Follows the caller's signal and the session's. */
  readonly signal: AbortSignal;
  /** Whether the request stays on the home origin, the only one that gets credentials. */
  readonly isHome: boolean;
}

/** Writes query parameters, repeating the name of an array. */
function buildQueryString(query: ApiQueryParams): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item != null) params.append(key, queryText(key, item));
    }
  }
  return params.toString();
}

/** Writes one value: a `Date` as an ISO instant; an object has no query form and is a caller bug. */
function queryText(key: string, item: unknown): string {
  if (item instanceof Date) return item.toISOString();
  if (typeof item === 'object') throw new TypeError(`Query parameter "${key}" must be a primitive or a Date.`);
  return String(item);
}

/** Checks for a body `fetch` sends as it is, without JSON encoding. */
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

/** Creates the failed result of one code. */
function failWith(code: ApiFailureCode, response?: Response): Result<never, ApiFailure> {
  return fail(ApiFailureFactory.create(code, response));
}

/** Reads a cancelled or timed out request as its failed result. */
function interrupted(signal: AbortSignal, error?: unknown): Result<never, ApiFailure> | undefined {
  if (isTimeoutError(error) || (signal.aborted && isTimeoutError(signal.reason)))
    return failWith(ApiFailureCode.Timeout);
  return signal.aborted || isAbortError(error) ? failWith(ApiFailureCode.Cancelled) : undefined;
}

/** Settles one step of the transport: a rejection is the interruption behind it, else a transport failure. */
async function settle<T>(
  work: () => Promise<T>,
  signal: AbortSignal,
  response?: Response,
): Promise<Result<T, ApiFailure>> {
  try {
    const value = await awaitRequest(work, signal);
    return interrupted(signal) ?? ok(value);
  } catch (error) {
    return interrupted(signal, error) ?? failWith(ApiFailureCode.Transport, response);
  }
}

/** Parses JSON text with the request's codec, natively without one. */
function parseJson(text: string, json: ApiJsonCodec | null | undefined): Result<unknown, unknown> {
  if (json) return json.parse(text);
  try {
    return ok(JSON.parse(text));
  } catch (error) {
    return fail(error);
  }
}

/** Creates one member per verb, and `request`, whose method comes from its options. */
function perVerb<T>(create: (verb?: HttpMethod) => T): Record<keyof ApiDetailedClient, T> {
  return {
    request: create(),
    get: create(HttpMethod.Get),
    post: create(HttpMethod.Post),
    put: create(HttpMethod.Put),
    patch: create(HttpMethod.Patch),
    delete: create(HttpMethod.Delete),
  };
}

/** The content type of a JSON answer. */
const JsonContentTypeRegex = /^application\/(?:[\w.-]+\+)?json(?:;|$)/i;

/** The query and the fragment of a URL. */
const QueryOrFragmentRegex = /[?#].*$/su;

/** The methods a retry may repeat. */
const IdempotentMethods: ReadonlyArray<string> = [HttpMethod.Get, HttpMethod.Head, HttpMethod.Options];

/** The `credentials` mode that sends cookies to any origin. */
const IncludeCredentials: RequestCredentials = 'include';

/** The `credentials` mode that sends cookies to the page's own origin only. */
const SameOriginCredentials: RequestCredentials = 'same-origin';

/** Creates a client that returns expected transport and protocol failures; a decoder's own bug still throws. */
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
  const send = (url: string, init: RequestInit): Promise<Response> => (options.fetch ?? globalThis.fetch)(url, init);

  /** Sends one attempt and reads its answer. */
  const attempt = async (request: PreparedRequest, token: string | null): Promise<RequestOutcome> => {
    const { url, method, signal, body, json, isHome, response: kind } = request;
    const headers = new Headers({
      Accept: kind === undefined || kind === ApiResponseKind.Json ? 'application/json' : '*/*',
    });
    const addHeaders = (extra?: HeadersInit): void =>
      new Headers(extra ?? undefined).forEach((value, key) => headers.set(key, value));
    if (request.hasJsonBody) headers.set('Content-Type', 'application/json');
    addHeaders(defaultHeaders);
    if (token != null) headers.set('Authorization', `Bearer ${token}`);
    if (isHome && antiforgery && AntiforgeryExtensions.isUnsafe(method)) {
      const xsrf = antiforgery.getToken
        ? antiforgery.getToken()
        : AntiforgeryExtensions.readToken(antiforgery.cookieName);
      if (xsrf != null) headers.set(antiforgery.headerName ?? AntiforgeryDefaults.headerName, xsrf);
    }
    addHeaders(request.headers);
    // `include` would send cookies to any origin; off the home origin it drops to `same-origin`, which sends none.
    const cookies = isHome || credentials !== IncludeCredentials ? credentials : SameOriginCredentials;
    const sent = await settle(
      () =>
        send(url, {
          method,
          headers,
          signal,
          ...(cookies && { credentials: cookies }),
          ...(body !== undefined && { body }),
        }),
      signal,
    );
    if (!sent.ok) return sent;
    const response = sent.value;
    const success = (value: unknown): RequestOutcome =>
      ok({
        value,
        status: response.status,
        headers: Object.freeze(Object.fromEntries(response.headers)),
        url: response.url,
      });
    if (response.ok && (kind === ApiResponseKind.Blob || kind === ApiResponseKind.ArrayBuffer)) {
      const read = (): Promise<Blob | ArrayBuffer> =>
        kind === ApiResponseKind.Blob ? response.blob() : response.arrayBuffer();
      const bytes = await settle(read, signal, response);
      return bytes.ok ? success(bytes.value) : bytes;
    }
    const read = await settle(() => response.text(), signal, response);
    if (!response.ok) {
      // Reading optional diagnostics must not hide the HTTP status, and neither must a malformed body.
      if (!read.ok && read.failure.code !== ApiFailureCode.Transport) return read;
      const diagnostics = read.ok && read.value !== '' ? parseJson(read.value, json) : undefined;
      return (
        interrupted(signal) ??
        fail((request.envelope ?? envelope).toFailure(diagnostics?.ok ? diagnostics.value : undefined, response))
      );
    }
    if (!read.ok) return read;
    const text = read.value;
    const protocolFailure = () => failWith(ApiFailureCode.Protocol, response);
    if (kind === ApiResponseKind.Empty) return text === '' ? success(undefined) : protocolFailure();
    if (kind === ApiResponseKind.Text) return success(text);
    if (kind === ApiResponseKind.OptionalJson && text === '') return success(null);
    if (text === '' || !JsonContentTypeRegex.test(response.headers.get('Content-Type') ?? '')) return protocolFailure();
    const parsed = parseJson(text, json);
    const stopped = interrupted(signal);
    if (stopped) return stopped;
    if (!parsed.ok) return protocolFailure();
    const payload = request.unwrap === false ? parsed : (request.envelope ?? envelope).unwrap(parsed.value, response);
    if (!payload.ok) return payload;
    const decoded = request.decode ? request.decode(payload.value) : payload;
    return interrupted(signal) ?? (decoded.ok ? success(decoded.value) : decoded);
  };

  /** Runs one request to its last attempt: credentials, the antiforgery refresh, retries and the session's 401. */
  const run = async (
    path: string,
    init: RequestOptions,
    signal: AbortSignal,
    origin: RequestSnapshot | undefined,
  ): Promise<RequestOutcome> => {
    const cancelled = interrupted(signal);
    if (cancelled) return cancelled;
    const query = init.query ? buildQueryString(init.query) : '';
    const url = `${joinUrl(baseUrl, path)}${query ? (path.includes('?') ? '&' : '?') + query : ''}`;
    // `fetch` leaves a lower-case `patch` as it is, and servers refuse it.
    const method = (init.method ?? HttpMethod.Get).toUpperCase();
    const json = init.json === undefined ? options.json : init.json;
    const passthrough = init.body !== undefined && isPassthroughBody(init.body, init.json === null);
    const hasJsonBody = init.body !== undefined && !passthrough;
    let body: BodyInit | undefined;
    if (passthrough) body = init.body as BodyInit;
    else if (hasJsonBody && json) {
      const encoded = json.stringify(init.body);
      const stopped = interrupted(signal);
      if (stopped) return stopped;
      if (!encoded.ok) return failWith(ApiFailureCode.Validation);
      body = encoded.value;
    } else if (hasJsonBody) body = JSON.stringify(init.body);
    // Credentials go only where the request stays on the home origin; a server-supplied absolute URL is sent bare.
    const isHome = isHomeOrigin(url, baseUrl);
    const request: PreparedRequest = { ...init, url, method, signal, body, hasJsonBody, json, isHome };
    let retries = 0;
    let previousDelayMs = 0;
    let canRefresh = AntiforgeryExtensions.isUnsafe(method);
    for (;;) {
      // Read per attempt: a retry after a long backoff must not send a token that expired meanwhile.
      let token: string | null = null;
      try {
        if (isHome && getAuthToken) token = await awaitRequest(getAuthToken, signal);
      } catch (error) {
        const stopped = interrupted(signal, error);
        if (stopped) return stopped;
        throw error;
      }
      const result = await attempt(request, token);
      const stopped = interrupted(signal);
      if (stopped) return stopped;
      if (result.ok) return result;
      // Tagged with the endpoint, so a report or log names it without the transport.
      const failure = { ...result.failure, request: { method, url: url.replace(QueryOrFragmentRegex, '') } };
      const refreshPath = canRefresh && antiforgery?.refreshPath;
      if (refreshPath && (antiforgery.isRejection ?? AntiforgeryExtensions.isRejection)(failure)) {
        // Once: the retry reports a second rejection. A failed refresh is left for it to report too.
        canRefresh = false;
        const refresh = { method: HttpMethod.Get, signal, ...(credentials && { credentials }) };
        await settle(() => send(joinUrl(baseUrl, refreshPath), { ...refresh, cache: 'no-store' }), signal);
        const stopped = interrupted(signal);
        if (stopped) return stopped;
        continue;
      }
      const retryable = failure.code === ApiFailureCode.Http || failure.code === ApiFailureCode.Transport;
      const idempotent = IdempotentMethods.includes(method);
      if (retry !== false && retryable && idempotent && shouldRetry(retry, retries, failure.status)) {
        retries += 1;
        // A server's own wait (429, 503) replaces the computed backoff; the policy's cap still bounds it.
        const advised =
          failure.status === HttpStatus.TooManyRequests || failure.status === HttpStatus.ServiceUnavailable
            ? readRetryAfterMs(failure.headers)
            : undefined;
        const delayMs =
          advised === undefined
            ? computeRetryDelay(retry, retries, previousDelayMs)
            : Math.min(advised, retry.maxDelayMs ?? Infinity, MaxTimerMs);
        retry.onRetry?.({ attempt: retries, error: new ApiError(failure), status: failure.status, delayMs });
        await sleep(delayMs, signal);
        previousDelayMs = delayMs;
        continue;
      }
      // Only the home origin was sent the session's credentials, so only it can say the session ended.
      if (failure.status === HttpStatus.Unauthorized && isHome && (!origin || origin.isCurrent()))
        options.onUnauthorized?.(failure, origin);
      // A 401 that ended its own session resolves cancelled, like every other request of that session.
      return interrupted(signal) ?? fail(failure);
    }
  };

  const execute = async (path: string, init: RequestOptions): Promise<RequestOutcome> => {
    const origin = options.scope?.capture();
    const { signal, dispose } = combineSignals(init.signal, origin?.signal);
    // Not `try`/`finally`: a bundler keeps whole constant tables for code inside a `try`.
    return run(path, init, signal, origin).finally(dispose);
  };

  const sendWith =
    (verb?: HttpMethod) =>
    (path: string, init: RequestOptions = {}): Promise<RequestOutcome> =>
      execute(path, verb ? { ...init, method: verb } : init);

  return {
    detailed: perVerb((verb) => sendWith(verb) as ApiDetailedMethod),
    ...perVerb((verb) => {
      const detailed = sendWith(verb);
      return ((path: string, init?: RequestOptions) =>
        detailed(path, init).then((result) => (result.ok ? ok(result.value.value) : result))) as ApiMethod;
    }),
  };
}
