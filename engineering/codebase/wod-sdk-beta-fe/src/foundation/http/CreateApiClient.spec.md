# API client

Source: [CreateApiClient.ts](CreateApiClient.ts), [Envelope.ts](Envelope.ts), [ApiFailure.ts](ApiFailure.ts),
[ApiFailureExtensions.ts](ApiFailureExtensions.ts).

Public import: `import { createApiClient } from '@wod-sdk-beta/fe/foundation/http';`.

Cancellation, scopes and detailed responses are in [RequestScope.spec.md](RequestScope.spec.md); schema decoders in
[ApiDecoderExtensions.spec.md](ApiDecoderExtensions.spec.md).

## Request bodies

`body` is sent as follows; `Content-Type` is set to `application/json` only for the encoded case.

| `body`                                                                                                          | Sent as                                                                                                   |
| --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `FormData`, `Blob` (so `File`), `URLSearchParams`, `ReadableStream`, `ArrayBuffer`, a typed array or `DataView` | As it is, with no JSON `Content-Type`: `fetch` sets the type (a multipart boundary for `FormData`)        |
| A string and `json: null`                                                                                       | As it is: the caller already encoded it                                                                   |
| A string without `json: null`, an object, an array, a number, a boolean or `null`                               | Encoded by the client's codec (`json` option) or `JSON.stringify`; a string becomes a JSON string literal |

`json: null` on a request selects native JSON and tells the client the string body is final. A body the codec cannot
encode fails as `validation` before any request is sent. `Content-Type` and `Accept` given in `headers` win.

## Base URL

`baseUrl` is prefixed to every path and to the antiforgery `refreshPath`. The slashes it ends with are dropped before a
path that starts with one, so `https://x/` and `/a` give `https://x/a`, and a base of `/` stays on the page's origin.
A path with no leading slash keeps one slash after a base that ended with any, and joins as it is otherwise.

## Query

`query` values are appended in key order. `null` and `undefined` are skipped; an array repeats the key once per
item (the same skips apply per item). A `Date` becomes its ISO instant (`toISOString()`); any other object throws a
`TypeError` naming the key, because it has no query form, so serialise it first. Everything else is `String(value)`.

## Failures

A request never throws for an expected outcome: it returns `Result<T, ApiFailure>`. `failure.code` names where it
broke (`http`, `transport`, `cancelled`, `timeout`, `protocol`, `validation`); `failure.type` is the transport-independent
category a caller switches on:

| Outcome                                                                 | `failure.type`                                         |
| ----------------------------------------------------------------------- | ------------------------------------------------------ |
| Cancelled by the caller's signal or a scope                             | `cancelled`                                            |
| Request timeout                                                         | `timeout`                                              |
| Body the codec cannot encode                                            | `validation`                                           |
| HTTP 401 / 403 / 404 / 409                                              | `unauthorized` / `forbidden` / `notFound` / `conflict` |
| HTTP 400 or 422 whose problem body has a non-empty `errors` list or map | `validation`                                           |
| Network failure, HTTP 429 and HTTP 5xx                                  | `unavailable`                                          |
| Anything else (other 4xx, a protocol failure)                           | `unexpected`                                           |

`HttpStatus` names the statuses a caller compares `failure.status` with (`HttpStatus.TooManyRequests`), for the cases
`failure.type` folds together.

`ApiFailureExtensions.retryAfterMs(failure)` is the wait the failure's `Retry-After` asks for, in milliseconds from now
(a past date is `0`), or `undefined` with no failure, no header or an unreadable one.

`ApiFailureExtensions.isTransient(failure, statuses = DefaultTransientStatuses)` answers whether trying again might
succeed: a `transport` or `timeout` failure, or an `http` failure whose status is in `statuses` (408, 429, 500, 502,
503 and 504 by default). A cancellation, a protocol or validation failure and any other status are
final. Use it instead of a hand-written predicate. The client's own `retry` policy repeats only `GET`, `HEAD` and
`OPTIONS`, and only `http` and `transport` failures.

## Credentials and the base origin

The bearer token (`getAuthToken`) and the antiforgery header go only to the base origin: the origin of an absolute
`baseUrl`, else the page's (`location.origin`). The final request URL is resolved the way the browser parses it, so a
relative path, a same-origin absolute URL and the client's own `baseUrl` keep both headers; an absolute URL on another
origin, a protocol-relative one (`//host/x`), a backslash form (`/\host/x`) and a path that turns the base host into another
(`baseUrl: 'https://api.example'` with `'.evil.example/x'`) are sent without them, and `getAuthToken` and the
antiforgery `getToken` are not called for them. The request is not refused: a presigned or other server-supplied absolute
URL is legitimate. With no absolute `baseUrl` and no page origin (a server, or an opaque `about:blank` page) only a
relative path is trusted. `defaultHeaders` and a request's own `headers` are the caller's and go out as given, and a
`null` from a JavaScript caller counts as none. The fetch `credentials` option goes out as set, except that `'include'` drops to `'same-origin'` off the base origin, so the
browser sends no cookies there; `'omit'`, `'same-origin'` and an unset option are unchanged. `onUnauthorized` fires only
for a 401 from the base origin: a request off it carried none of the session's credentials, so its 401 says nothing
about the session and reaches the caller as an ordinary `http` failure.

## Retries

`retry` repeats `GET`, `HEAD` and `OPTIONS` after an `http` or `transport` failure whose status the policy lists.
Before each wait the client reads `Retry-After` from the failure's `headers` on a 429 or 503: whole seconds, or an HTTP
date (a past date or `0` retries at once). That wait replaces the computed backoff and is capped by `maxDelayMs`
(uncapped when the policy sets none, and never above the timer limit); an unreadable value, or any other status, keeps
the computed backoff. `Retry-After` is read inside the loop and is not a field of `ApiFailure`. `getAuthToken` runs before
every attempt, a retry and the one antiforgery-refresh repeat included, so each attempt sends the current token.

## Response modes

| `response`                          | Result                                                                                                | Empty body             |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------- |
| `'json'` (default)                  | The decoded `T`; `decode` is required for a typed payload                                             | A protocol failure     |
| `'optionalJson'`                    | `T \| null`: `null` when the body is empty (a 204, or a 200 with nothing); `decode` is skipped for it | `null`                 |
| `'empty'`                           | `void`; a non-empty body is a protocol failure                                                        | `undefined`            |
| `'text'`, `'blob'`, `'arrayBuffer'` | The raw body                                                                                          | `''` or an empty value |

A non-empty body that is not JSON is still a protocol failure under `optionalJson`.

## Envelopes

The client's `envelope` option (default `wodEnvelope`) unwraps a success body and turns a non-success body into a
failure. A request overrides it with its own `envelope`; `unwrap: false` skips unwrapping for that request.

| Envelope           | Success body                                                              | Non-success body                          |
| ------------------ | ------------------------------------------------------------------------- | ----------------------------------------- |
| `wodEnvelope`      | Must be an object with its own `data` member; else protocol failure       | An object becomes the failure's `problem` |
| `rawEnvelope`      | Used as it is                                                             | `problem` is `null`                       |
| `optionalEnvelope` | `data` when the object has its own `data` member, else the value as it is | As `wodEnvelope`                          |

```ts
const result = await client.get('/api/profile', {
  response: 'optionalJson',
  envelope: optionalEnvelope,
  decode: decodeProfile,
});
if (!result.ok && ApiFailureExtensions.isTransient(result.failure)) scheduleRetry();
```

## Verification

[RequestBodies.test.ts](../../../tests/unit/foundation/http/RequestBodies.test.ts) covers the body table, `json: null`
and the query forms; [ApiFailureMapping.test.ts](../../../tests/unit/foundation/http/ApiFailureMapping.test.ts) covers
the failure mapping, `isTransient`, `optionalJson` and `optionalEnvelope`;
[RequestLifetime.test.ts](../../../tests/unit/foundation/http/RequestLifetime.test.ts) covers cancellation and scopes;
[CredentialOrigin.test.ts](../../../tests/unit/foundation/http/CredentialOrigin.test.ts) covers the base origin and the
credential headers; [RetryAfter.test.ts](../../../tests/unit/foundation/http/RetryAfter.test.ts) covers `Retry-After`,
`retryAfterMs` and the per-attempt token; [BaseUrl.test.ts](../../../tests/unit/foundation/http/BaseUrl.test.ts) covers
the base URL join. `tests/unit/foundation/FoundationBoundaries.test.ts` checks that `FieldErrors.ts` reaches no
file under `foundation/numbers`.
