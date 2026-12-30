// The built-in multipart upload over `XMLHttpRequest`, the only portable source of upload progress.

import { AbortError } from '../async/Abort';
import { AntiforgeryDefaults, AntiforgeryExtensions, type ApiAntiforgeryOptions } from '../http/Antiforgery';
import { isHomeOrigin } from '../http/HomeOrigin';
import { HttpMethod } from '../http/HttpMethod';
import { HttpStatus } from '../http/HttpStatus';
import { UploadHttpError, type UploadTransport, type UploadTransportContext } from './UploadTransport';

/** Configures the built-in `XMLHttpRequest` multipart transport. */
export interface XhrUploadTransportOptions {
  /** The endpoint the file is sent to. */
  readonly url: string;

  /** The API origin when it differs from the page; tokens and credentials reach only that home origin. */
  readonly baseUrl?: string;

  /** The HTTP method. Defaults to `POST`. */
  readonly method?: string;

  /** Extra headers or a function returning them, read per attempt; `Content-Type` is ignored. */
  readonly headers?:
    | Readonly<Record<string, string>>
    | (() => Readonly<Record<string, string>> | Promise<Readonly<Record<string, string>>>);

  /** The bearer token, read per attempt and sent to the home origin only; `null` sends none. */
  readonly getAuthToken?: () => string | null | Promise<string | null>;

  /** The antiforgery token for unsafe methods, read per attempt; `refreshPath` and `isRejection` are ignored. */
  readonly antiforgery?: ApiAntiforgeryOptions;

  /** The multipart field name the file is sent under. Defaults to `file`. */
  readonly fieldName?: string;

  /** Whether to send cookies cross-origin, false by default and always off the home origin. */
  readonly withCredentials?: boolean;
}

/** The message every cancelled upload rejects with. */
const AbortedMessage = 'The upload was aborted.';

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
 * Creates a transport that sends each file as multipart form data, with upload progress.
 * @remarks Resolves the parsed body and rejects {@link UploadHttpError} or `AbortError`.
 */
export function xhrUploadTransport<TResult = unknown>(options: XhrUploadTransportOptions): UploadTransport<TResult> {
  const {
    url,
    baseUrl = '',
    method = HttpMethod.Post,
    headers,
    getAuthToken,
    antiforgery,
    fieldName = 'file',
    withCredentials = false,
  } = options;

  /** One attempt's headers: `headers`, then the bearer, then antiforgery, tokens for the home origin only. */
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
          reject(new AbortError(AbortedMessage));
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
            reject(new AbortError(AbortedMessage));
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
              if (status >= HttpStatus.Ok && status < HttpStatus.MultipleChoices) {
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
            settle(() => reject(new AbortError(AbortedMessage)));
          });

          xhr.send(body);
        }
      });
    },
  };
}
