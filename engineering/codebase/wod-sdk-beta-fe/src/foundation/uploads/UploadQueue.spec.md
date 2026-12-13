# Upload queue lifetime contract

- Cancelled or removed work occupies its concurrency slot until the underlying transport settles.
- Late progress from a previous attempt cannot overwrite the active attempt's progress.
- Subscriber exceptions cannot interrupt scheduling, settlement or cancellation.
- A retry-policy failure settles the item as failed; background queue promises do not reject unobserved.
- The owned Vue queue cancels its remaining uploads on scope disposal.
- `useUploadQueueVersion` (under `useUploadQueueSnapshot` and `useUploadQueue`) subscribes through `onClientReady`: on
  mount inside a component, at once inside an `effectScope`; disposing the scope unsubscribes.
- Synchronous XHR send failure removes the abort listener and rejects the upload promise.

## XHR transport headers

[XhrUploadTransport.ts](XhrUploadTransport.ts) reads its request headers for every upload attempt, so a retry sends
current values:

- `headers` is a record or a function (sync or async) returning one.
- `getAuthToken` sends `Authorization: Bearer <token>` over an `Authorization` entry of `headers`; a `null` token sends
  none. It has the shape of `createApiClient`'s option.
- `antiforgery` takes `createApiClient`'s `ApiAntiforgeryOptions` and echoes the token (the cookie, or `getToken`) on
  unsafe methods only. `refreshPath` and `isRejection` are ignored: a stale-token rejection reaches the queue as an
  `UploadHttpError`, and the retry re-reads the cookie.
- Precedence, last wins: `headers`, the bearer token, the antiforgery token. A `Content-Type` entry is always dropped:
  the browser owns the multipart boundary.
- The bearer token, the antiforgery token and `withCredentials` go only to the home origin; see
  [Credentials and the home origin](#credentials-and-the-home-origin).
- A header read that rejects rejects the upload (nothing is sent; the queue's retry policy treats it as status `0`).
  The abort listener is attached before the read, so a cancel settles at once with an `AbortError` and nothing is
  sent when the signal fired during the read.

## Credentials and the home origin

The bearer token (`getAuthToken`), the antiforgery header and `withCredentials` go only to the home origin, by the
rule `createApiClient` applies (D9; [Credentials and the base origin](../http/CreateApiClient.spec.md#credentials-and-the-base-origin)),
which both read from one internal module, `../http/HomeOrigin.ts`. The home origin is the origin of an absolute
`baseUrl`, else the page's (`location.origin`). `url` is resolved the way the browser parses it: a relative path, a
same-origin absolute URL and the `baseUrl` origin are home; an absolute URL on another origin (a presigned bucket
URL), a protocol-relative one (`//host/k`) and the same host on another port or scheme are not. With no absolute
`baseUrl` and no page origin (a server, or an opaque `about:blank` page) only a relative `url` is home.

For a `url` off the home origin the upload is not refused. It goes out:

- without `Authorization`: `getAuthToken` is not called, so a caller's own `Authorization` entry in `headers` is
  the only one sent;
- without the antiforgery header: neither the cookie nor `getToken` is read;
- with `withCredentials` `false`, even when the option is `true`, so the browser sends no cookies there;
- with the caller's own `headers`, static or function, as given. They are the caller's, as `defaultHeaders` are in
  the http client.

A `url` on the home origin behaves as the previous section says. `baseUrl` is the API origin when it differs from the
page: with `baseUrl: 'https://api.example'` on a page at `https://app.example`, an upload to
`https://api.example/upload` carries the credentials and one to `https://app.example/upload` does not. The origin is
read for every attempt, so a retry decides the same way.

Regression coverage: [header reads, merge, queue retry and origin cases](../../../tests/unit/foundation/uploads/UploadHeaders.dom.test.ts),
[the http rule](../../../tests/unit/foundation/http/CredentialOrigin.test.ts),
[runtime units](../../../tests/unit/foundation/browser/RuntimeLifetimes.test.ts),
[runtime hooks](../../../tests/unit/foundation/browser/RuntimeLifetimes.dom.test.ts) and
[queue concurrency](../../../tests/unit/foundation/browser/Optimization.test.ts).
