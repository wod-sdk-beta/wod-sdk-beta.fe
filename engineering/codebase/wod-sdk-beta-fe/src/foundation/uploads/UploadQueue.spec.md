# Upload queue lifetime contract

- Cancelled or removed work occupies its concurrency slot until the underlying transport settles.
- Late progress from a previous attempt cannot overwrite the active attempt's progress.
- Subscriber exceptions cannot interrupt scheduling, settlement or cancellation; they are reported as uncaught errors.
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

## Notes on `UploadItem.ts`

The item contract — the vocabulary the queue, the composable, and any UI row all speak. Split from the queue so a
consumer can type a prop (`item: UploadItem<MyResponse>`) without importing the store.

Non-obvious decisions:
- `status` is a const-object union, not a TS `enum` — matches `BackoffStrategy` / `CommandRunFailureCode` and stays
  erasable under `isolatedModules` + `verbatimModuleSyntax`.
- An item is IMMUTABLE: the queue replaces the whole object on every change rather than mutating in place, so a
  UI row can key on item identity and a listener can diff snapshots. Nothing here is ever written twice.
- A file rejected up front (wrong type / too big) still becomes an item — status `failed` plus a `rejection`
  reason. Dropping it silently would leave the user staring at a picker that "did nothing"; making it an item
  means the same list renders the reason. `rejection` is what separates "never attempted" from "the transport
  failed", which is why `retry()` refuses the former: a 20 MB file stays 20 MB no matter how often it is sent.
- `attempt` counts attempts STARTED over the item's lifetime, not retries: `0` while queued, `1` on the first
  upload, `2` after one retry. A manual `retry()` continues the count rather than resetting it, so the number
  always answers "how many times has this file been put on the wire".

## Notes on `UploadQueue.ts`

The scheduler — the headless core of the uploads vector. Owns admission (validate), ordering, a bounded
concurrency pool, retry, cancellation, and progress aggregation. Framework-free (no Vue import) so it can be
created at module scope, inside a provider, or in a plain node test; `UseUploadQueue.ts` is the Vue seam on
top, exactly as `commands` splits `CommandRegistry` from `UseCommandRegistry.ts`.

THE CONTRACT: NOTHING HERE THROWS AT THE CALLER. A transport that rejects, a transport that throws
synchronously, a cancelled attempt, and a file rejected up front are all NORMAL OUTCOMES that land on an item's
`status` and leave the pool running. A queue whose `add` could throw would force a try/catch around a drop
handler, and one failing file would take down the other nine.

Non-obvious decisions:
- RETRY MATH IS NOT WRITTEN HERE. `shouldRetry` decides, `computeRetryDelay` sizes the wait, both from
  `foundation/resilience` — the same primitives `foundation/http`'s client and `/query` use, so an upload backs
  off identically to every other request in the app. The wait is `sleep` (`foundation/async`), which waits the
  delay it is handed; nothing here computes one.
- `shouldRetry` is status-driven, so a transport failure is read for a numeric `status`
  (`readErrorStatus`). No status ⇒ `0` ⇒ transient under the default policy: a dropped connection retries,
  a `413` does not. That is the correct default for uploads, where the payload is unchanged by a retry.
- A CANCELLED UPLOAD IS NEVER RETRIED. `isAbortError` (plus a direct `signal.aborted` check, for a transport
  that rejects with something else) short-circuits before the retry decision. Retrying a cancel would make the
  button lie.
- An item stays `uploading` THROUGH its backoff wait, holding its concurrency slot. Freeing the slot would let
  a queue of failing files spawn unbounded parallel waiters and defeat the cap.
- Progress is normalized on the RATIO the transport reports, not its raw `loaded`: a multipart body is bigger
  than the file (boundary + headers), so `loaded` alone would overshoot `file.size`.
- `version()` exists for the subscribing composable: `items()` builds a fresh array per call, so it can never
  be the tracked value (identity changes on every read). The monotonic counter is the stable cursor; items
  themselves are swapped immutably so a row can key on item identity.
- Every mutation notifies, including each progress event. A chatty transport therefore means frequent
  listeners; throttle in YOUR listener if that matters — the queue will not silently drop state changes.
- `patch` is a no-op for an unknown id. An in-flight upload whose item was `remove`d or `clear`ed keeps running
  until its abort lands, and its late writes must not resurrect a deleted row.

## Notes on `UploadTransport.ts`

The transport seam — the one thing this slice does NOT own. The queue solves scheduling (concurrency, retry,
cancellation, progress aggregation); how a byte actually reaches a server is the consumer's decision, so
`UploadTransport` is an interface they implement and `createUploadQueue` requires. Nothing in the queue
references `fetch`, `XMLHttpRequest`, a URL, or a header — swap in S3 multipart, tus, a presigned PUT, or an
in-memory fake without touching the scheduler. `XhrUploadTransport.ts` ships one implementation as a
convenience, not as the contract.

Non-obvious decisions:
- `onProgress` reports the TRANSPORT's numbers (`loaded` / `total`), not the file's. A multipart body carries
  boundary + header overhead, so `total` legitimately exceeds `file.size` and `loaded` can too. The queue
  normalizes on the ratio; a transport must not pre-scale, it just forwards what it observes.
- Retry eligibility is status-driven because `foundation/resilience`'s `shouldRetry` is status-driven. A
  transport signals "this is a 413, don't bother retrying" by throwing an error with a numeric `status` —
  `UploadHttpError` is the ready-made carrier. `readErrorStatus` reads that field STRUCTURALLY, so an
  `ApiError` from `foundation/http`, or any custom error with a `status`, interoperates without this slice
  depending on the HTTP layer.
- No status ⇒ `0`, which `DefaultTransientStatuses` treats as transient. A thrown `TypeError` from a dropped
  connection is therefore retryable by default, which is the behaviour you want; a `4xx` you deliberately
  surfaced is not.

## Notes on `UseUploadQueue.ts`

The Vue subscription seam over a queue — how a component updates as uploads progress. Mirrors `commands`'
`UseCommandRegistry.ts`: the store is framework-free, this file is the only part that imports Vue.

Non-obvious decisions:
- These track `queue.version()` as the subscription snapshot, NOT `items()` / `state()`. Both build a fresh
  value per call, so either as the snapshot would look changed on every read. The monotonic counter is
  identity-stable between mutations; the arrays and the aggregate derive from it through a `computed`.
- The subscription is `foundation/state`'s `useStoreVersion`: attached once the client is ready and dropped with
  the scope. A queue is plain in-memory state, so the SSR pass reads a correct version rather than a placeholder.
- `useUploadQueueSnapshot(queue)` takes the queue EXPLICITLY, so an app that owns a module-scope queue (uploads
  that must survive tearing down the panel) can subscribe without this file creating anything.
- `useUploadQueue(options)` is the convenience on top and creates its queue ONCE, at setup — the queue holds
  in-flight work, so rebuilding it on a changed option would strand running uploads. Consequence, stated
  plainly: `concurrency` / `accept` / `maxSize` / `retry` are read at SETUP and later changes are ignored.
  Need them dynamic → own the queue and re-create it deliberately.
- `transport` is the exception: it is delegated through `toValue`, so an inline `{ upload: ... }` closing over
  current props stays live instead of being frozen at setup. Same trick `provideCommands` uses for `onError`,
  and it is what makes the common inline call site correct without any memoization by the caller.
- The action callbacks are the queue's own methods, already referentially stable, so nothing wraps them.

## Notes on `XhrUploadTransport.ts`

The one built-in transport — a multipart `POST` over `XMLHttpRequest`.

WHY XHR AND NOT `fetch`: `fetch` CANNOT REPORT REQUEST-BODY PROGRESS. Its `ReadableStream` progress story
covers the RESPONSE body only; there is no upload-side equivalent, and the streaming-request work
(`duplex: 'half'`) is neither universally shipped nor a progress API. `XMLHttpRequest.upload` fires real
`progress` events with `loaded` / `total` during the send, so it remains the only portable way to drive an
upload progress bar. That single fact — not legacy inertia — is why this file exists in 2026.

It is a convenience, never a dependency: `UploadQueue` knows only the `UploadTransport` interface, so a
consumer who needs S3 multipart, tus, or a presigned PUT (and no progress bar) writes their own with `fetch`
and loses nothing.

Non-obvious decisions:
- `Content-Type` is deliberately NOT settable through `headers`. The browser derives it from the `FormData`
  body, including the multipart boundary; setting it by hand produces a body the server cannot parse. An
  explicit `content-type` entry is dropped rather than silently corrupting the request.
- Headers are read PER UPLOAD, not once at construction. `headers` may be a function, and `getAuthToken` and
  `antiforgery` are the http client's own knobs (`createApiClient`), so a token that rotated or expired during a
  long queue, or an antiforgery cookie issued after sign-in, is current on every attempt (a retry reads again).
  Precedence, last wins: `headers`, then the bearer token, then the antiforgery token. Antiforgery applies to
  unsafe methods only and its `refreshPath` / `isRejection` are ignored: a stale-cookie rejection reaches the
  queue as an `UploadHttpError`, and its retry re-reads the cookie.
- The credentials stay on the home origin (D9, the http client's rule): the origin of an absolute `baseUrl`, else
  the page's. A `url` off it, such as a presigned bucket URL, is not refused; it goes out without `Authorization`
  and the antiforgery header, `getAuthToken` and the antiforgery token are not read for it, and `withCredentials`
  drops to `false`. The caller's own `headers` are theirs and go out as given, as `defaultHeaders` do there.
- The abort listener is attached BEFORE the headers are read, so a cancel does not wait on a slow
  `getAuthToken`, and nothing is sent when the signal fired while the read was in flight.
- Abort rejects with `AbortError` (`foundation/async`), not a `DOMException`: `foundation/errors`'
  `isAbortError` matches on `name`, which holds across realms (iframe · worker) and in environments without
  the global. `xhr.abort()` also fires `load`-adjacent events in some engines, so a `settled` latch guarantees
  exactly one settlement.
- The abort listener is removed on every exit path. A long-lived `AbortSignal` (one per queue item, reused
  across a `cancelAll`) would otherwise accumulate one listener per attempt.
- A non-2xx rejects with `UploadHttpError` carrying the status, which is what makes the queue's retry decision
  HTTP-aware: `503` retries under the default policy, `413` stops immediately.

## Notes on `index.ts`

uploads — foundation seam. A headless upload queue: admission (`accept` / `maxSize` via `foundation/files`),
bounded concurrency, retry, cancellation, and progress aggregation, plus the Vue seam that binds it. The
scheduler is framework-free — create a queue at module scope, in a provider, or in a plain node test.

The layering that matters: this slice owns SCHEDULING, never TRANSPORT. `UploadTransport` is the seam a
consumer implements, so S3 multipart, tus, a presigned PUT, or a test fake all drop in unchanged. One built-in
implementation ships — `xhrUploadTransport` — because `XMLHttpRequest` remains the only portable way to observe
request-body progress (`fetch` reports response progress only), and a progress bar is the whole point.

Nothing is re-implemented here that another foundation slice already owns: retry timing is `foundation/
resilience` (`shouldRetry` + `computeRetryDelay` — the same primitives the HTTP client and `/query` use, so an
upload backs off exactly like every other request), accept-matching and name sanitizing are `foundation/files`,
failure normalization and cancellation detection are `foundation/errors`, and human-readable sizes are
`foundation/formatters`.

Contract worth knowing before you wire a UI: NOTHING THROWS AT THE CALLER. A rejecting transport, a cancelled
attempt, and a file that fails validation are all normal outcomes carried on an item's `status`, and the pool
keeps running through all three.
