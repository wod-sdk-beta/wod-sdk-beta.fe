# Sync channel lifetime contract

- Storage transport delivers each event's captured payload, including bursts before listeners run.
- Malformed envelopes are ignored. Closing an endpoint prevents future delivery or sending.
- A throwing subscriber or leadership listener never stops the others and is reported as an uncaught error.
- Resetting a memory hub closes every endpoint; old handles cannot communicate with replacement peers.
- `useSyncChannel`, `useLeaderElection` open their channel through `onClientReady`: on mount inside a component, at
  once inside an `effectScope` or a Pinia setup store, never on the server. Disposing the scope closes it.

Regression coverage: [runtime units](../../../tests/unit/foundation/browser/RuntimeLifetimes.test.ts) and
[runtime hooks](../../../tests/unit/foundation/browser/RuntimeLifetimes.dom.test.ts).

## Notes on `CreateSyncChannel.ts`

The channel factory and its three transports. One dispatch path serves all of them, which is the whole point:
the receiving RULES (drop your own message, drop a duplicate, never let a listener's throw escape) live here
once, and a transport only has to move bytes.

TRANSPORT LADDER (`auto`): `BroadcastChannel` → `storage` event → inert. Each rung is strictly weaker than the
one above, and a rung that is unavailable falls through instead of throwing — an explicit `transport:
'broadcast'` in a browser without it still yields a working channel, just a lesser one.

THE `storage` FALLBACK IS A GENUINE DOWNGRADE, not a polyfill. Its known weaknesses, all inherent:
  - JSON only. The envelope round-trips through `StorageBroker`, so a `Map`, `Set`, `Date`, `undefined`,
    cyclic object, or `ArrayBuffer` does not survive — `BroadcastChannel` structured-clones all of those.
  - Same-origin only, like `localStorage` itself. (`BroadcastChannel` is also same-origin, so this one is a
    wash — stated because consumers ask.)
  - Each storage event carries its own newValue; reading the current key would lose earlier burst messages.
  - Delivery is best-effort and unordered across senders; there is no ack and no queue.
  - The last envelope is left in storage on purpose. Removing it would fire a second `storage` event in every
    peer for no payload, and nothing reads the key on join.
  - Blocked storage (Safari private mode, a sandboxed iframe, quota) degrades the write to a silent no-op —
    the broker already swallows it, so the channel simply delivers nothing.

WHY `post` HAS A `try`: `BroadcastChannel.postMessage` throws `DataCloneError` for a payload the structured
clone algorithm rejects — a function, a DOM node, a class instance with a live handle. That is the one place
a caller could otherwise be surprised by a throw from this slice, and the contract says nothing here throws.

## Notes on `LeaderElection.ts`

Exactly one tab does the work. The recurring cross-tab problem this solves: five open tabs each opening a
WebSocket, each running the same poll, each firing the same notification. Electing a leader lets four of them
stand down, and — the part that is easy to get wrong — lets one of them take over when the leader dies.

WHY NOT `navigator.locks`: `LockManager.request` is the browser's own answer and is genuinely better where it
exists — the lock is released by the browser itself when the tab dies, with no timeout and no heartbeat. It is
also absent from every Safari before 15.4 and from every non-secure context, and it cannot express "tell me
when I've LOST leadership" without holding a promise open. This implementation needs neither, rides on the
same channel as the rest of the slice, and works wherever a message can be delivered.

THE ALGORITHM, and why it is shaped this way:
  - CLAIM WINDOW. A starting tab does not wait out the full timeout to discover whether a leader exists; it
    posts a `claim` and listens for `claimWindowMs`. A live leader answers with a heartbeat and the claimant
    stands down. Silence means the throne is empty. Startup therefore costs ~150ms, not ~3.5s.
  - TIE-BREAK: LOWEST ID WINS. Two tabs claiming in the same window each see the other's claim, and both
    apply the same total order, so exactly one concludes it won — no extra round-trip, no coin flip. Ids are
    UUIDv7 (`createSyncChannel`), which is TIME-ORDERED: lowest id = earliest-created tab. So the rule is not
    arbitrary, it is "the tab that has been open longest leads", which is also the tab most likely to hold
    warm state.
  - HEARTBEAT + EXPIRY IS THE WHOLE POINT. A tab that is killed — process crash, force-quit, OOM, laptop lid,
    `pagehide` never firing — cannot announce anything. So leadership is a LEASE, not a grant: the leader
    re-asserts every `heartbeatIntervalMs`, and any follower that sees nothing for `timeoutMs` presumes it dead
    and claims. Without this the whole slice would deadlock on its first crash, which is the failure mode
    leader election exists to prevent.
  - SPLIT BRAIN HEALS. Two leaders can coexist briefly (a channel partition, a suspended-then-resumed tab
    whose lease expired elsewhere). On hearing a rival heartbeat the higher id steps down; the lower re-asserts.

INVARIANT ON THE TIMINGS: `timeoutMs` must exceed `heartbeatIntervalMs` by a comfortable multiple — the default
3500 / 1000 tolerates two dropped or delayed heartbeats. Set them too close and a merely busy main thread
(a long task, a background-throttled timer) reads as a crash and leadership flaps. Not clamped, because a
test legitimately wants tight values; stated because a consumer legitimately gets it wrong.

SAFETY, NOT LIVENESS-AT-ANY-COST: during a partition each side may elect its own leader. This is a UI
coordination tool — use it to suppress duplicate work, never as a distributed lock over something that must
not happen twice.

## Notes on `MemorySyncHub.ts`

The in-process channel double — `memoryBroker`'s parallel for this slice, and for the same reason: a
consumer testing cross-tab behaviour needs two endpoints that can talk without a browser, a second tab, or a
real transport.

WHY IT EXISTS RATHER THAN "just use the real thing in tests": Node has `BroadcastChannel`, but it delivers
through the event loop. Under `vi.useFakeTimers` the loop is no longer the test's to drive, so a leader
election — whose entire logic is timers reacting to messages — becomes a race between faked timers and real
async delivery. This hub delivers SYNCHRONOUSLY, inside `post`, which collapses that race: post, and every
peer has already reacted before the next line runs. That makes heartbeat, expiry, and hand-over assertions
deterministic instead of flaky.

It keeps every rule the real transports keep — sender exclusion, safe fan-out, closed endpoints going quiet —
because a double that is more forgiving than production is a double that hides bugs.

WHAT IT DELIBERATELY DOES NOT MODEL: structured-clone or JSON round-tripping. Payloads are passed by
reference, so a test can pass a `Map` the `storage` fallback would have destroyed, and a mutation after
`post` is visible to the receiver. Serialization limits belong to the transports; assert those against the
transport that has them.

## Notes on `SyncChannel.ts`

The cross-tab wire contract — the vocabulary every transport in this slice speaks, kept in its own module so
the factory, the hooks, the leader election, and the in-memory test hub all agree on one shape.

WHY AN ENVELOPE AND NOT A BARE MESSAGE: `BroadcastChannel` already refuses to deliver a tab its own message,
but the `storage`-event fallback has no such rule — a write is visible to every listener that shares the
origin, and in the fallback's own tab the listener would happily fire on its own write. Normalizing that
difference needs a sender identity ON THE WIRE, so both transports wrap the payload the same way and the
dispatch path filters `sender === self` once, for everyone. The envelope also carries `seq`, which does two
jobs the timestamp cannot: it makes every write to the fallback's single storage key a distinct string (some
browsers skip the `storage` event when `setItem` writes a byte-identical value), and it gives the receiver a
stable identity for a duplicate dispatch.

`TMessage` IS A COMPILE-TIME CONTRACT ONLY. A peer is another copy of the page, not a trusted caller — the
envelope shape is validated at runtime, the payload inside it is not. A tab running an older bundle can put
anything in `message`; a consumer that treats a channel as a security or integrity boundary is holding it
wrong. Same-origin only, and only as trustworthy as the origin's own code.

## Notes on `UseLeaderElection.ts`

Vue binding for `createLeaderElection` — joins on mount, resigns and leaves when the scope is disposed.

WHY THE TEARDOWN PATH MATTERS MORE THAN USUAL: `close` resigns first, so a departing leader hands over in a
claim window (~150ms) instead of leaving its peers to wait out the full lease (~3.5s) for a tab that is
perfectly alive and simply navigating. The expiry path stays as the backstop for the tab that dies without
ever running this cleanup.

`isLeader` STARTS FALSE, ALWAYS. There is no election on the server, and no synchronous answer on the client
either — a fresh participant is a candidate until its claim window closes. So the first paint is always a
follower, and leadership arrives later. That makes the composable SSR-safe by construction (server and client
agree on the first paint), and it is why the election is joined in `onClientReady` rather than at setup:
`createLeaderElection` opens a channel, which reaches for `BroadcastChannel` and `window`.

Leader-only work therefore belongs in a `watch` on `isLeader`, never in a render branch that assumes the
answer is settled.

## Notes on `UseSyncChannel.ts`

Vue binding for `createSyncChannel` — one channel per scope, torn down when the scope is disposed.

THE LIFETIME RULE THIS ENFORCES: a channel holds a real `BroadcastChannel` (or a window listener), so a
component that opens one and forgets it leaks a handle that keeps receiving after the tree is gone. Binding
the channel to `onClientReady` / `onScopeDispose` makes the disposal automatic.

OPENED FROM `onClientReady`, NEVER FROM AN IMMEDIATE WATCHER. `createSyncChannel` reaches for `BroadcastChannel`
and, on the fallback path, `window`; an immediate watcher also runs during a server render, where neither
exists. The channel is a client-only object, so `onClientReady` is exactly the right seam.

`onMessage` IS CALLED THROUGH THE CLOSURE, not captured into the subscription. A component's `setup` runs
once, so the original's callback-in-a-ref indirection is unnecessary here — but the indirection is preserved
in spirit: the subscription forwards to whatever `onMessage` is bound now, so the channel stays put.

SAME REASONING FOR `options`, WITH A CAVEAT: they are read ONCE, when the channel opens. Changing `transport`,
`broker`, or `keyPrefix` afterwards does NOT rebuild the channel — only `name` does. Options are
configuration, not state; a consumer that genuinely needs to swap transports at runtime should remount with a
`key`. This mirrors how `usePersistentState` pins its broker.

## Notes on `index.ts`

sync — foundation seam. The general cross-tab messaging vector: `createSyncChannel` (a typed channel over
`BroadcastChannel`, with a `storage`-event fallback and an SSR no-op), `createLeaderElection` (exactly one tab
does the work, with a lease that survives a crash), `memorySyncHub` (the in-process test double), and the
two Vue bindings `useSyncChannel` / `useLeaderElection`. No components, no HTTP — a
"you have unsaved changes in another tab" banner is a consumer of these rules, not their owner.

SCOPE BOUNDARY vs `usePersistentState` (`foundation/storage`) — READ THIS BEFORE ADDING EITHER.
`usePersistentState` ALREADY SYNCS ACROSS TABS and is not superseded by anything here. The two answer
different questions:

  - `usePersistentState` asks "is this value still the same?" It persists to `localStorage` and adopts the
    `storage` event, which reports only THAT a key changed. That is a state MIRROR: durable, one value per
    key, no vocabulary beyond the value itself. It cannot express "the user just logged out", "flush your
    draft", "another tab took the socket" — those are not values, and nothing about them belongs in storage.
  - This slice asks "what just happened?" It carries arbitrary typed messages between tabs with no persistence
    at all, so an event stays an event: `post({ kind: 'session-expired' })` reaches every tab and leaves
    nothing behind to be re-read, stale, on the next visit.

So: durable value → `usePersistentState`. Ephemeral event or live-shared state → this slice. The pairing is
deliberate and neither is a workaround for the other.

COULD `usePersistentState` BE REBUILT ON THIS CHANNEL? Partly, and it should not be rebuilt entirely. Its
cross-tab half maps cleanly onto a channel and would GAIN from it: `BroadcastChannel` where available (no
storage write per notification), an explicit `{ key, value }` message instead of the `storage` event's
"something changed, go re-read it", and the same delivery rules on every browser. But its persistence half is
the reason it exists — a value must survive the last tab closing, and no channel can do that. The honest
refactor keeps `StorageBroker` as the source of truth and swaps only the NOTIFICATION path onto a channel;
the `storage` listener would still be needed as the fallback, since a tab that was closed during the write
hears no message and must re-read on mount either way. Worth doing when this slice has consumers proving the
channel out — not urgent, and not a reason to touch a working composable now.

DEFINING CONTRACT: NOTHING HERE THROWS. Every entry point is called from an effect, a click handler, or a
timer and answers with a value or silence. A missing `BroadcastChannel`, a missing `window`, blocked storage
and a payload the structured clone algorithm refuses are ordinary conditions, absorbed at the boundary; a
consumer listener that throws is reported as an uncaught error and never reaches the caller. A single-tab app and
a server render behave identically: the channel simply has no peers, and the sole participant in an election is
its leader.

SAME-ORIGIN, SAME-BROWSER, AND NOT A TRUST BOUNDARY. Peers are other copies of this page — not authenticated
callers. The generic `TMessage` is a compile-time contract: a tab running an older bundle can put anything on
the wire, so treat an inbound message with the same suspicion as any other input, and never use an election
as a lock over something that must not happen twice.
