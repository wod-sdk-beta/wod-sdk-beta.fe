# Connection lifecycle contract

- Socket state, open, message and close observers may fail without interrupting transport cleanup or reconnects.
- Event-stream parse and consumer errors reach `onError`; they do not escape the native event callback.
- Poller state-observer errors cannot stop scheduling; work itself remains sequential.
- Native transport and wrapper reconnect ownership remain distinct; an active browser reconnect is not duplicated.
- Explicit close or stop cancels pending scheduling and releases native listeners.
- `usePolling`, `useSocket` and `useEventStream` start through `onClientReady`: on mount inside a component, at once
  inside an `effectScope` or a Pinia setup store, never on the server. Disposing the scope releases them.

## Connectivity

- `readOnlineStatus` and `subscribeOnline` are `foundation/device`'s reader (`device/OnlineStatus.ts`), re-exported here
  for the plain factories, which cannot call `useOnlineStatus`.
- `navigator.onLine` is trustworthy when `false`; `true` only means a link exists, as behind a captive portal, a dead
  VPN or a server that is down. It drives "stop polling" and "wait before retrying", never "this will work".
- `waitForOnline` resolves a verdict and never throws, unlike `withTimeout`: its callers are already on a failure path,
  where `if (await waitForOnline({ timeoutMs: 5_000 })) retry();` reads as the question asked. It leaves no timer or
  listener behind, and without a `window` it answers with the current read.

Regression coverage: [runtime units](../../../tests/unit/foundation/browser/RuntimeLifetimes.test.ts).

## Notes on `ConnectionState.ts`

The connection vocabulary shared by every long-lived transport in this slice, plus the two sets of WIRE
ready-state numbers the platform uses.

WHY A SEPARATE STATE FROM THE WIRE NUMBER: `EventSource.readyState` and `WebSocket.readyState` are both
small integers, they overlap numerically, and they mean DIFFERENT things — `2` is `CLOSED` for an
`EventSource` and `CLOSING` for a `WebSocket`. Worse, neither can express "the socket is down and this
wrapper is waiting out a backoff delay before the next attempt", which is the state a UI most wants to
render ("reconnecting…"). `EventSource` reports that situation as `CONNECTING`, indistinguishable from the
very first connect. So consumers get this string union and never see a raw integer.

WHY THE NUMBERS ARE SPELLED OUT HERE RATHER THAN READ OFF THE GLOBALS: `WebSocket.OPEN` is a static member
of a class that does not exist under SSR, in a node test, or in a browser with the API disabled. Reading it
at module scope is a `ReferenceError` at import time — the exact failure this slice promises never to have.
The values are fixed by the WHATWG spec and cannot drift, so hardcoding them is both safe and the only
SSR-correct option.

## Notes on `CreateEventStream.ts`

Server-Sent Events with typed named-event handlers and a reconnect that does NOT fight the browser's own.

THE DOUBLE-RECONNECT TRAP, which is the whole reason this wrapper is subtle. `EventSource` already
reconnects by itself: on an ordinary drop the browser sets `readyState` back to `CONNECTING`, waits out its
own delay (the server can set it with a `retry:` field), and re-opens the SAME `EventSource` object. It
fires `error` while doing so. So the naive wrapper — "on error, make a new `EventSource`" — ends up with
TWO live connections for one drop: the browser's retry on the old object, plus the wrapper's new one. Each
subsequent drop doubles again. The symptom is duplicated events and a server that sees connection counts
climb, never a thrown error, which is why this ships to production so often.

HOW THIS AVOIDS IT: the `error` handler branches on `source.readyState`, which is the only signal that
distinguishes the two cases.
  - `CONNECTING` (0) — the browser owns this retry and is already running it. The wrapper arms NO timer and
    builds NO `EventSource`; it only reports the error with `owner: 'browser'` and shows `reconnecting`.
  - `CLOSED` (2) — the browser has given up for good (a non-2xx response, a wrong content type, a bad
    CORS preflight; none of these are retried by the spec). Only here does the wrapper take over: it
    detaches its listeners, closes the dead object, and schedules a fresh connect on `resilience` backoff.
The two owners are therefore mutually exclusive by construction, and `ReconnectOwner` reports which one is
acting so a consumer can log it. The scheduler's own stacking guard backstops the invariant.

WHY THE FATAL CASE STILL RETRIES AT ALL: the browser abandons the stream on a 502 from a proxy that is
restarting, or on the 401 that follows an expired token — both routinely fix themselves. Leaving the page
permanently dead because a gateway blinked is worse than a bounded reconnect, and a caller who disagrees
passes `retry: false`.

NAMED EVENTS ARE A MAP, NOT A SWITCH. A server sending `event: order-updated` delivers to a listener
registered for that exact name, and NOT to `onmessage` — a detail that silently breaks the "I subscribed to
onMessage but receive nothing" case. `options.events` registers one real listener per key, and the generic
parameter types each payload independently.

## Notes on `CreateSocketClient.ts`

A WebSocket client that fixes the three bugs every hand-rolled one has: dropped early sends, an
intentional close that reconnects anyway, and a half-open socket nobody notices.

(1) MESSAGES SENT WHILE `CONNECTING` ARE LOST. A `WebSocket` is not usable the moment it is constructed —
the handshake takes a round trip, and `send()` during `CONNECTING` throws `InvalidStateError`. The bug is
not the throw; it is that the throw happens in code that looks obviously correct (`const s =
createSocket(); s.send(hello)`) and disappears on a fast local connection, so it ships. This client QUEUES
anything sent before `OPEN` and flushes it, in order, on open — the same queue that covers sends during a
reconnect, when the socket is `CONNECTING` again for seconds at a time.

The queue is BOUNDED (`queueLimit`, default 100) and drops the OLDEST frame when full. Unbounded is not an
option: a tab left open through an hour-long outage would otherwise accumulate every frame the app ever
tried to send and hand the server all of them at once on reconnect. Oldest-first is the right end to drop
for the state-update traffic sockets usually carry, where the newest frame supersedes the ones behind it —
a caller whose messages are commands rather than state should keep `queueLimit` small and watch
`queuedCount`.

(2) AN INTENTIONAL `close()` MUST NOT RECONNECT. `onclose` fires for a network drop and for a deliberate
close identically, so a reconnect handler wired to it fights every logout, unmount, and navigation — the
socket keeps coming back, usually with the OLD credentials. A single `closedByCaller` flag, set before the
close is requested, is the whole fix; every reconnect path checks it.

(3) A HALF-OPEN SOCKET REPORTS `OPEN` FOREVER. When a peer vanishes without a close frame — a laptop lid, a
dropped NAT entry, a killed load balancer — TCP has nothing to report, so `onclose` never fires and
`readyState` stays `OPEN`. The connection is dead and the app cannot tell. The only detector is an
application-level heartbeat: send a ping, require traffic back within a deadline, treat silence as death
and reconnect. Note the ping MUST be application-level — the WebSocket protocol has real ping/pong frames,
but browsers expose no API to send one, so a server-side-only heartbeat cannot be observed from here.

ANY INBOUND FRAME CLEARS THE PONG DEADLINE, not just a frame matching some pong shape. A socket delivering
data is alive by definition, so requiring a specific reply would kill healthy busy connections whose pong
is merely queued behind other traffic. This also means a server needs no pong support at all for the
heartbeat to be useful on a chatty socket.

All reconnect delays come from `Reconnect.ts`, hence from `foundation/resilience`. None are computed here.

## Notes on `Reconnect.ts`

The one place in this slice that decides WHEN to reconnect — and it decides nothing itself. Every delay
comes from `foundation/resilience`'s `computeRetryDelay`, and every "should we even try again" answer comes
from its `shouldRetry`. That slice owns retry POLICY (growth, jitter, cap, attempt budget); this scheduler
owns only the timer and the attempt counter. Changing how backoff behaves means editing `resilience`, never
this file — the same split `foundation/async`'s `retryAsync` follows.

WHY A SHARED SCHEDULER RATHER THAN A `setTimeout` IN EACH TRANSPORT: both `createEventStream` and
`createSocketClient` need identical bookkeeping — the attempt count, the previous delay (decorrelated
jitter is a function of it), a cancellable handle, and a reset on success. Written twice they drift, and
the half that drifts is always the reset: a client that forgets to zero its counter after a successful
reconnect spends the rest of the session waiting the maximum delay after every blip.

THE STACKING GUARD IS THE LOAD-BEARING PART. `schedule()` refuses to arm a second timer while one is
pending. Both transports can be told about the same failure through more than one path — a WebSocket that
errors then closes fires BOTH handlers, and an `EventSource` can report an error while a retry is already
waiting — and without this guard each path arms its own timer, so a single drop produces two connections.
Two sockets both "work", which is why this bug survives review: the symptom is duplicated messages and a
doubled server load, not an obvious failure.

`shouldRetry` IS QUERIED WITH STATUS `0`. It grades HTTP statuses, and a dropped stream has none — `0` is
exactly the "network / unknown" code `resilience` reserves for that, and it is a member of
`DefaultTransientStatuses`, so a default policy treats a drop as transient. A caller who genuinely wants a
stream that never reconnects passes `retry: false` rather than fighting the status vocabulary.

## Notes on `UseEventStream.ts`

Vue binding for `createEventStream` — one stream per scope, closed when the scope is disposed.

THE LIFETIME RULE THIS ENFORCES: an `EventSource` is a live HTTP connection that outlives the component
that opened it. Nothing about unmounting a tree closes it, so a route change away from a page holding an
un-closed stream leaves the connection open, the handlers subscribed, and the reconnect timer armed — and
navigating back opens a SECOND one. Binding the stream to `onClientReady` / `onScopeDispose` makes the teardown
automatic.

OPENED FROM `onClientReady`, NEVER FROM AN IMMEDIATE WATCHER. `createEventStream` resolves `EventSource` inside
the call, and an immediate watcher also runs during a server render. `onClientReady` is client-only by
construction, so the SSR pass reports `closed` / `isSupported: true` and the stream opens at hydration.

HANDLERS ARE READ THROUGH `toValue` AT CALL TIME, the Vue counterpart of the original's handlers-in-a-ref.
A component's `setup` runs once, so a plain options object is already stable — but a caller that wants
genuinely live handlers can pass a ref or getter and every callback re-reads it per event, with the stream
itself staying put.

OPTIONS ARE READ ONCE, when the stream opens. Changing `retry`, `events`, or `withCredentials` after mount
does NOT rebuild the stream; only `url` does. Options are configuration, not state — a consumer that must
genuinely swap them at runtime should remount with a `key`. This mirrors `useSyncChannel` in
`foundation/channels`.

A `null` URL MEANS "NOT YET", not "broken" — the shape every real app needs while it waits for a token or a
route param. No stream is opened, and the state reads `closed`.

## Notes on `UseSocket.ts`

Vue binding for `createSocketClient` — one socket per scope, closed when the scope is disposed.

THE LIFETIME RULE THIS ENFORCES: a `WebSocket` abandoned by its component stays connected, keeps its
heartbeat interval running, and keeps reconnecting on backoff — forever, since nothing else holds a
reference with which to close it. In an SPA that is one leaked socket per visit to the page, and the server
sees the connection count climb with no matching users. Binding the client to `onClientReady` /
`onScopeDispose` makes the teardown automatic.

OPENED FROM `onClientReady`, NEVER FROM AN IMMEDIATE WATCHER. `createSocketClient` resolves `WebSocket` inside
the call, and an immediate watcher also runs during a server render, where that global does not exist.

THE RETURNED `send` IS ALWAYS SAFE TO CALL. It reads the current client from the closure, so it never goes
stale, and it works BEFORE the socket finishes connecting — the client's queue is what makes that true (see
`CreateSocketClient.ts`, bug 1). Calling it after disposal is a no-op rather than a crash, which matters
because an in-flight event handler routinely outlives the tree.

HANDLERS ARE READ THROUGH `toValue` AT CALL TIME, options are read once, and a `null` URL means "not yet" —
same three rules as `useEventStream`, for the same reasons.

## Notes on `index.ts`

net — foundation seam. The LONG-LIVED connection layer: Server-Sent Events (`createEventStream`),
WebSockets (`createSocketClient`), interval polling (`createPoller`), and connectivity liveness
(`waitForOnline`), each with a Vue binding.

SCOPE BOUNDARY WITH `foundation/http` — READ BEFORE ADDING ANYTHING HERE. That slice owns REQUEST/RESPONSE:
`createApiClient` is the HTTP client, and it already covers envelope unwrapping, `ProblemDetails` →
`ApiError`, bearer and cookie auth, and the 401 hook. THIS SLICE IS NOT A SECOND HTTP CLIENT and must never
grow into one. The split is by connection SHAPE, not by protocol:

  - one request, one response, then done  → `foundation/http`
  - a connection the server pushes down, or a loop the client repeats  → here

So a `fetch` wrapper, a request interceptor, or anything that parses a `ProblemDetails` body belongs in
`http`. `createPoller` deliberately takes an arbitrary `fn` rather than a URL for exactly this reason: it
schedules work, it does not know how to make a request, and the `fn` a consumer passes is normally an
`ApiClient` call. The two slices compose at the call site and share no code.

EVERY FACTORY RETURNS A DISPOSER, AND NOTHING MAY LEAK. This slice's failure mode is not a wrong value, it
is an accumulating one: a stream still connected after its route unmounted, an interval still pinging a
socket that closed, a `visibilitychange` listener per poller ever created. Each of `createEventStream`,
`createSocketClient`, and `createPoller` therefore tears down every timer, listener, and handle it created,
and the tests assert `vi.getTimerCount() === 0` and a zeroed listener count after disposal rather than
trusting the code to be careful.

ALL RECONNECT BACKOFF COMES FROM `foundation/resilience`. `Reconnect.ts` is the only file that schedules a
retry, and it computes no delay of its own — `computeRetryDelay` and `shouldRetry` decide everything.

SSR-SAFE BY CONSTRUCTION. No `EventSource`, `WebSocket`, `document`, or `window` is touched at module
scope; each is resolved inside the call that needs it. The three bindings go further and open nothing until
`onClientReady`, so an immediate watcher can never reach a platform global during a server render. Where the
API is absent the answer is defined and inert — `isSupported: false`, state `closed`, disposers that no-op —
never a throw an SSR render cannot catch.
