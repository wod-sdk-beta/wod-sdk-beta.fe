// The one built-in transport — a multipart `POST` over `XMLHttpRequest`.
//
// WHY XHR AND NOT `fetch`: `fetch` CANNOT REPORT REQUEST-BODY PROGRESS. Its `ReadableStream` progress story
// covers the RESPONSE body only; there is no upload-side equivalent, and the streaming-request work
// (`duplex: 'half'`) is neither universally shipped nor a progress API. `XMLHttpRequest.upload` fires real
// `progress` events with `loaded` / `total` during the send, so it remains the only portable way to drive an
// upload progress bar. That single fact — not legacy inertia — is why this file exists in 2026.
//
// It is a convenience, never a dependency: `UploadQueue` knows only the `UploadTransport` interface, so a
// consumer who needs S3 multipart, tus, or a presigned PUT (and no progress bar) writes their own with `fetch`
// and loses nothing.
//
// Non-obvious decisions:
// - `Content-Type` is deliberately NOT settable through `headers`. The browser derives it from the `FormData`
//   body, including the multipart boundary; setting it by hand produces a body the server cannot parse. An
//   explicit `content-type` entry is dropped rather than silently corrupting the request.
// - Headers are read PER UPLOAD, not once at construction. `headers` may be a function, and `getAuthToken` and
//   `antiforgery` are the http client's own knobs (`createApiClient`), so a token that rotated or expired during a
//   long queue, or an antiforgery cookie issued after sign-in, is current on every attempt (a retry reads again).
//   Precedence, last wins: `headers`, then the bearer token, then the antiforgery token. Antiforgery applies to
//   unsafe methods only and its `refreshPath` / `isRejection` are ignored: a stale-cookie rejection reaches the
//   queue as an `UploadHttpError`, and its retry re-reads the cookie.
// - The credentials stay on the home origin (D9, the http client's rule): the origin of an absolute `baseUrl`, else
//   the page's. A `url` off it, such as a presigned bucket URL, is not refused; it goes out without `Authorization`
//   and the antiforgery header, `getAuthToken` and the antiforgery token are not read for it, and `withCredentials`
//   drops to `false`. The caller's own `headers` are theirs and go out as given, as `defaultHeaders` do there.
// - The abort listener is attached BEFORE the headers are read, so a cancel does not wait on a slow
//   `getAuthToken`, and nothing is sent when the signal fired while the read was in flight.
// - Abort rejects with a plain `AbortError`-named error, not a `DOMException` subclass check: `foundation/errors`'
//   `isAbortError` matches on `name`, which holds across realms (iframe · worker) and in environments without
//   the global. `xhr.abort()` also fires `load`-adjacent events in some engines, so a `settled` latch guarantees
//   exactly one settlement.
// - The abort listener is removed on every exit path. A long-lived `AbortSignal` (one per queue item, reused
//   across a `cancelAll`) would otherwise accumulate one listener per attempt.
// - A non-2xx rejects with `UploadHttpError` carrying the status, which is what makes the queue's retry decision
//   HTTP-aware: `503` retries under the default policy, `413` stops immediately.

import { AntiforgeryDefaults, AntiforgeryExtensions, type ApiAntiforgeryOptions } from '../http/Antiforgery';
import { isHomeOrigin } from '../http/HomeOrigin';
import { UploadHttpError, type UploadTransport, type UploadTransportContext } from './UploadTransport';

/** Configures the built-in `XMLHttpRequest` multipart transport. */
export interface XhrUploadTransportOptions {
  /** The endpoint the file is sent to. */
  readonly url: string;

  /**
   * The API origin when it differs from the page. Its origin, else the page's, is the only one the bearer token, the
   * antiforgery header and `withCredentials` reach; a `url` on another origin is sent without them.
   */
  readonly baseUrl?: string;

  /** The HTTP method. Defaults to `POST`. */
  readonly method?: string;

  /**
   * Extra request headers, or a function returning them (sync or async), read for every upload attempt. A
   * `Content-Type` entry is ignored — the browser owns it (multipart boundary).
   */
  readonly headers?:
    | Readonly<Record<string, string>>
    | (() => Readonly<Record<string, string>> | Promise<Readonly<Record<string, string>>>);

  /**
   * Supplies the bearer token, read for every upload attempt; a token sends `Authorization: Bearer <token>`
   * over an `Authorization` entry of `headers`, `null` sends none. The same shape as `createApiClient`'s. Not read
   * for a `url` off the home origin.
   */
  readonly getAuthToken?: () => string | null | Promise<string | null>;

  /**
   * Echoes the antiforgery token on unsafe methods, read for every upload attempt (the cookie, or `getToken`).
   * The same options `createApiClient` takes; `refreshPath` and `isRejection` are ignored here. Neither the cookie
   * nor `getToken` is read for a `url` off the home origin.
   */
  readonly antiforgery?: ApiAntiforgeryOptions;

  /** The multipart field name the file is sent under. Defaults to `file`. */
  readonly fieldName?: string;

  /**
   * Whether to send cookies / TLS client certs cross-origin (`XMLHttpRequest.withCredentials`). Defaults `false`;
   * always `false` for a `url` off the home origin.
   */
  readonly withCredentials?: boolean;
}

/** Creates the `AbortError`-named rejection every cancellation path shares — recognized by `isAbortError`. */
function createAbortError(): Error {
  const error = new Error('The upload was aborted.');
  error.name = 'AbortError';
  return error;
}

/** Parses a response body: JSON when it parses, the raw string when it does not, `undefined` when empty. */
function parseResponseBody(text: string): unknown {
  if (text === '') return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

/**
 * Creates an {@link UploadTransport} that sends each file as a `multipart/form-data` request over
 * `XMLHttpRequest`, forwarding real upload-progress events to the queue.
 *
 * Resolves with the parsed JSON response body (the raw text when it is not JSON, `undefined` when empty), cast
 * to `TResult` — the server's contract is the caller's to declare. Rejects with {@link UploadHttpError} on a
 * non-2xx or a network failure, and with an `AbortError` when the attempt's signal fires.
 */
export function xhrUploadTransport<TResult = unknown>(options: XhrUploadTransportOptions): UploadTransport<TResult> {
  const {
    url,
    baseUrl = '',
    method = 'POST',
    headers,
    getAuthToken,
    antiforgery,
    fieldName = 'file',
    withCredentials = false,
  } = options;

  /**
   * Resolves the headers one attempt carries: `headers`, then the bearer token, then the antiforgery token. The two
   * tokens are neither read nor sent unless `home` says `url` is on the home origin.
   */
  const readHeaders = async (home: boolean): Promise<Array<[string, string]>> => {
    const entries = new Map<string, [string, string]>();
    const put = (name: string, value: string): void => {
      // Skipped, not overridden: the multipart boundary is generated with the body and cannot be restated.
      if (name.toLowerCase() === 'content-type') return;
      entries.set(name.toLowerCase(), [name, value]);
    };
    const resolved = typeof headers === 'function' ? await headers() : headers;
    for (const [name, value] of Object.entries(resolved ?? {})) put(name, value);
    const token = home && getAuthToken ? await getAuthToken() : null;
    if (token != null) put('Authorization', `Bearer ${token}`);
    if (home && antiforgery && AntiforgeryExtensions.isUnsafe(method)) {
      const xsrf = antiforgery.getToken
        ? antiforgery.getToken()
        : AntiforgeryExtensions.readToken(antiforgery.cookieName ?? AntiforgeryDefaults.cookieName);
      if (xsrf != null) put(antiforgery.headerName ?? AntiforgeryDefaults.headerName, xsrf);
    }
    return [...entries.values()];
  };

  return {
    upload(file: File, context: UploadTransportContext): Promise<TResult> {
      return new Promise<TResult>((resolve, reject) => {
        const { signal, onProgress } = context;
        if (signal.aborted) {
          reject(createAbortError());
          return;
        }
        const home = isHomeOrigin(url, baseUrl);

        let request: XMLHttpRequest | undefined;
        let settled = false;

        /** Settles exactly once and detaches the signal listener, whichever event won the race. */
        const settle = (action: () => void): void => {
          if (settled) return;
          settled = true;
          signal.removeEventListener('abort', onAbort);
          action();
        };

        function onAbort(): void {
          settle(() => {
            request?.abort();
            reject(createAbortError());
          });
        }

        // Attached before the headers are read: a cancel must not wait on a slow token.
        signal.addEventListener('abort', onAbort, { once: true });

        void readHeaders(home).then(
          (entries) => {
            if (settled) return;
            try {
              send(entries);
            } catch (error) {
              settle(() => reject(error));
            }
          },
          (error: unknown) => settle(() => reject(error)),
        );

        function send(entries: Array<[string, string]>): void {
          const xhr = new XMLHttpRequest();
          request = xhr;
          const body = new FormData();
          body.append(fieldName, file, file.name);

          xhr.open(method, url, true);
          xhr.withCredentials = home && withCredentials;
          for (const [name, value] of entries) xhr.setRequestHeader(name, value);

          xhr.upload.addEventListener('progress', (event: ProgressEvent) => {
            onProgress(event.loaded, event.lengthComputable ? event.total : undefined);
          });

          xhr.addEventListener('load', () => {
            settle(() => {
              const { status, responseText } = xhr;
              if (status >= 200 && status < 300) {
                resolve(parseResponseBody(responseText) as TResult);
                return;
              }
              reject(
                new UploadHttpError(status, `Upload of "${file.name}" failed with status ${status}.`, responseText),
              );
            });
          });

          xhr.addEventListener('error', () => {
            // Status `0` — the request never reached a response. The default retry policy treats it as transient.
            settle(() => reject(new UploadHttpError(0, `Upload of "${file.name}" failed: network error.`)));
          });

          xhr.addEventListener('timeout', () => {
            settle(() => reject(new UploadHttpError(0, `Upload of "${file.name}" timed out.`)));
          });

          xhr.addEventListener('abort', () => {
            settle(() => reject(createAbortError()));
          });

          xhr.send(body);
        }
      });
    },
  };
}
