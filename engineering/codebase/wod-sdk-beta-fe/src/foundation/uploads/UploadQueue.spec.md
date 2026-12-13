# Upload queue lifetime contract

- Cancelled or removed work occupies its concurrency slot until the underlying transport settles.
- Late progress from a previous attempt cannot overwrite the active attempt's progress.
- Subscriber exceptions cannot interrupt scheduling, settlement or cancellation.
- A retry-policy failure settles the item as failed; background queue promises do not reject unobserved.
- The owned Vue queue cancels its remaining uploads on scope disposal.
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
- The credentials go to `url` as given. The caller names the endpoint, so a presigned cross-origin target leaves
  `getAuthToken` and `antiforgery` unset.
- A header read that rejects rejects the upload (nothing is sent; the queue's retry policy treats it as status `0`).
  The abort listener is attached before the read, so a cancel settles at once with an `AbortError` and nothing is
  sent when the signal fired during the read.

Regression coverage: [header reads](../../../tests/unit/foundation/uploads/UploadHeaders.dom.test.ts),
[runtime units](../../../tests/unit/foundation/browser/RuntimeLifetimes.test.ts),
[runtime hooks](../../../tests/unit/foundation/browser/RuntimeLifetimes.dom.test.ts) and
[queue concurrency](../../../tests/unit/foundation/browser/Optimization.test.ts).
