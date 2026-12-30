# UseAbortableRequest and UseAbortableResource

One piece of request state with two ways to start it: asked for, or driven by a source. Source:
[UseAbortableRequest.ts](UseAbortableRequest.ts), [UseAbortableResource.ts](UseAbortableResource.ts).

Public import: `import { useAbortableRequest, useAbortableResource } from '@wod-sdk-beta/fe/foundation/async';`.

## Which to use

| Need                                                          | Use                                  | Starts                  | Run again  |
| ------------------------------------------------------------- | ------------------------------------ | ----------------------- | ---------- |
| a save, a delete, a search on submit, any call with arguments | `useAbortableRequest(call)`          | `run(...args)`          | `run`      |
| the value of a route parameter, a prop or a filter            | `useAbortableResource(source, load)` | at once, then on change | `reload()` |

Both take a `Result`-returning call that gets an `AbortSignal` first (the resource: after the source).

## State

`value` and `failure` change only when a run settles, but for a new source; `isPending` alone tells that a run goes.

| The latest run           | `value`   | `failure`   |
| ------------------------ | --------- | ----------- |
| succeeds                 | its value | `null`      |
| fails                    | unchanged | its failure |
| is aborted or superseded | unchanged | unchanged   |
| starts for a new source  | unchanged | `null`      |

- `value` -- the last successful value; a later run keeps it, a failure too.
- `failure` -- the failure of the last settled run, so it stays on screen while the retry goes. A rejection that is
  not an abort arrives as thrown.
- `isPending` -- whether the latest run is going.
- In a template test `failure` before `value` (`v-if="failure"`, `v-else-if="value"`): the other order shows the older
  value over a newer failure.
- `reload()` of the resource follows the same rule. A change of its source clears `failure` at once: it told of the older
  source. `value` stays until the new one settles.

- A server render of a component sends no request: the resource holds `value` and `failure` `null` and `isPending`
  `true`, which is what the client renders before the first answer, so hydration matches.

## Latest wins

- A newer run aborts the call in flight, and a late answer from it changes nothing.
- Disposing the scope aborts too and clears `isPending`.
- `run` resolves the value of its own call, or `null` when it failed or was superseded. A command whose value is `void`
  resolves `undefined` on success, so test a command with `!== null`.

## Notes on `Abort.ts`

Cancellation seam — turns an `AbortSignal` into a promise rejection, for the vast majority of async work
that has no native `signal` parameter of its own (only `fetch` and a handful of platform APIs do).

THE ALREADY-ABORTED CASE IS THE ONE EVERYONE FORGETS. A signal handed in already aborted fires no `abort`
event — the event has been and gone. Code that only calls `addEventListener` therefore waits forever on a
signal that is *already* cancelled, which is the worst possible reading of "cancelled". Both helpers here
check `signal.aborted` FIRST, before any listener is attached, and `withAbort` never even invokes `fn`.

ABORTING DETACHES THE CALLER; IT DOES NOT CANCEL THE WORK. Nothing here can stop an already-running
promise — that power does not exist in the promise model. The underlying operation runs to completion and
its result is discarded. Pass the signal INTO the operation (`withAbort` hands it to `fn` for exactly
this) whenever the operation can honour one; otherwise accept that an aborted `abortable` leaves work
running in the background.

WE ALWAYS REJECT WITH OUR OWN `AbortError`, NEVER WITH `signal.reason`, which is a deliberate deviation
from `signal.throwIfAborted()`. `abort(reason)` accepts ANY value, so forwarding it would let an abort
arrive as, say, a plain `Error` that `isAbortError` does not recognize — and an unrecognized abort is a
live bug: `retryAsync` would retry a cancelled call, and `UploadQueue` would mark a cancel as a failure.
The invariant that every consumer keys on (`isAbortError(caught) === true` for every cancellation) is
worth more than reason pass-through, so the reason is preserved on `cause` instead of in the identity.

LISTENER DISCIPLINE: every listener is `{ once: true }` (self-removing when it fires) AND explicitly
removed on both settle paths. A signal outlives the call it cancels — one long-lived signal driving
hundreds of short calls would otherwise accumulate a listener per call and leak every closure it holds.

## Notes on `Combinators.ts`

Two combinators, and only two — the set is deliberately tight because the platform already ships
`Promise.all` / `race` / `any` / `allSettled`, and a slice that re-wraps them earns nothing while making
consumers learn a second vocabulary for the same operations. Each one here justifies itself by removing a
specific piece of boilerplate that the platform makes every caller write:

- `sequential(tasks)` — `Promise.all` starts everything at once, and there is NO platform combinator for
  "one at a time, in order". Hand-rolled it is a `for...of` with an accumulator and an `await` in the loop
  that lint rules flag; and the obvious clever versions (`reduce` over a promise chain) are hard to read
  and easy to get wrong. Needed whenever tasks are order-dependent — sequential migrations, an animation
  queue, a rate-limited endpoint that tolerates exactly one call at a time.

- `allSettledValues(promises)` — `Promise.allSettled` hands back a DISCRIMINATED UNION array, so every
  caller writing "give me whatever succeeded, drop the rest" repeats the same filter-then-map on
  `status === 'fulfilled'`, and repeats the type narrowing that goes with it. This is that line, once.

`sequential` IS NOT `mapLimit(tasks, 1, …)`, which is the obvious implementation and the wrong one. A
limiter of one gives ORDERING; it does not give SHORT-CIRCUITING. `mapLimit` submits every task up front,
so a failure at step 2 rejects the returned promise while the scheduler happily runs steps 3..n — its
queue knows nothing about the rejection. For the cases `sequential` exists to serve that is not a nuance
but a hazard: run migration 3 after migration 2 failed and the damage is real. So the loop below awaits
each task and stops at the first throw, and the delegation is deliberately NOT made. (`mapLimit` keeps
`Promise.all` semantics on purpose — a bounded `Promise.all` should behave like one — which is exactly
why the two cannot share an implementation.)

## Notes on `Deferred.ts`

The externally-settled promise — a promise plus the `resolve` / `reject` that close over it, handed back
to the caller instead of trapped inside an executor. Every other helper in this slice needs it: `pLimit`
hands a queued task's settlers to a scheduler that runs later, and `debounceAsync` parks N callers'
settlers until one trailing invocation resolves them all.

Why hand-rolled rather than `Promise.withResolvers()`: that landed in ES2024, and this package targets
ES2022 with a browser support floor below it. The shape is deliberately identical, so this file becomes
a one-line delegation the day the floor moves.

Non-obvious decision: the executor runs SYNCHRONOUSLY inside the `Promise` constructor, so `resolve` and
`reject` are always assigned before the constructor returns. TypeScript cannot see that through the
closure, hence the `!` assertions — the alternative (`| undefined` fields plus a guard on every call
site) would push a lie about the runtime into every consumer.

## Notes on `Limit.ts`

Bounded concurrency — run N tasks at once out of an unbounded submission stream. The gap this fills:
`Promise.all` starts EVERYTHING at once, which is fine for 5 items and a self-inflicted outage for 500
(browsers stall past ~6 connections per host, servers rate-limit, memory holds every in-flight payload).

`foundation/uploads`' `UploadQueue` already implements this privately (its `controllers` map is the pool
and `pump` is the scheduler) — it predates this slice and is NOT edited from here. Whether it should
later delegate is noted in the barrel; nothing in this file assumes it will.

ORDER IS GUARANTEED FOR START, NOT FOR COMPLETION, and the distinction is the whole contract. Tasks begin
in submission order — a FIFO queue drained one entry per freed slot — but a slow first task finishes after
a fast second one. Any caller that needs results in input order must key them by index rather than by
arrival, which is exactly what `mapLimit` does via `Promise.all`.

Non-obvious decisions:
- `active` is incremented SYNCHRONOUSLY inside `start`, before `fn` is called, so the counter can never
  lag behind reality. Incrementing after an `await` would open a window where two tasks both observe a
  free slot and the cap is briefly exceeded — the bug a test that only checks final results never sees.
- `fn` is invoked inside an async IIFE, so a task that throws SYNCHRONOUSLY rejects its own promise
  instead of taking down the scheduler. Without it, one bad task leaks a permanently-held slot and the
  pool deadlocks at N-1, then N-2, until nothing runs.
- The slot is freed in `finally` and `drain` is called there, so the pump advances on failure exactly as
  it does on success.
- The queue is drained with `shift()`. O(n) per drain in principle; irrelevant against the cost of the
  async work being scheduled, and it keeps the pool a dozen readable lines.

## Notes on `Rate.ts`

Rate shaping for async functions — collapse a burst into one call (`debounceAsync`), or cap a hot path to
one call per window (`throttleAsync`). Search-as-you-type, autosave-on-keystroke, save-on-scroll.

THE SUBTLE PART, AND THE REASON THESE ARE NOT THE USUAL DEBOUNCE WRAPPED IN A PROMISE: a debounced async
call must decide what to tell the callers it SUPERSEDES. Typing "abc" produces three calls and one
invocation, so two promises are left over. The naive implementation — keep the latest deferred, drop the
rest — leaves those two promises PERMANENTLY UNSETTLED. That is a silent leak with no error and no log:
every `await` on them is parked forever, holding its whole continuation (component state, closures,
request payloads) alive for the life of the page, and `try/finally` cleanup around such an await never
runs. In a UI it reads as a spinner that never stops on a request nobody can point to.

So EVERY superseded caller resolves with the LATEST invocation's result. Semantically honest — a debounce
promises "the answer as of when you stopped typing", and all three callers asked the same question, so
they get the same answer — and it makes the promise leak structurally impossible: the waiter list is
drained on every exit path. If a caller must distinguish its own invocation from a shared one, debounce
is the wrong primitive; use the raw call plus an abort signal.

Non-obvious decisions:
- Both wrappers expose `cancel()`, which is what makes them safe to unmount. It clears the pending timer
  and REJECTS parked waiters with an `AbortError` rather than leaving them hanging — the same leak in a
  different disguise. `isAbortError` recognizes it, so an effect's cleanup path swallows it normally.
- `debounceAsync` is TRAILING-EDGE and `throttleAsync` is LEADING-EDGE, which is the useful pairing rather
  than a symmetry oversight: debounce answers "the user stopped, act on the final state", throttle answers
  "act now, then ignore the flood".
- A rejection from `fn` fans out to every waiter it represented. They were all answered by that one call,
  so they all learn it failed.
- `throttleAsync` shares the in-flight promise for the whole window, so suppressed callers get the leading
  call's result rather than `undefined` — no caller has to handle a "was skipped" case that would
  otherwise infect its return type.

## Notes on `Retry.ts`

Retry for any async function — the generic sibling of the retry loop `UploadQueue` runs over its
transport.

NO BACKOFF MATH LIVES HERE, BY RULE. `shouldRetry` decides whether to go again and `computeRetryDelay`
sizes the wait, both from `foundation/resilience` — the same primitives `foundation/http`'s client,
`/query`, and `uploads` already use. So a retried call in this slice backs off IDENTICALLY to every other
retry in the app, and tuning the policy in one place moves all of them. Re-deriving exponential-with-
jitter here would be a second, silently diverging implementation of the one thing the resilience slice
exists to own. The wait is `sleep` (`Sleep.ts`), which waits the delay it is HANDED; it never computes one.

`shouldRetry` IS STATUS-DRIVEN, so a caught failure is read for a numeric `status` — structurally, so an
`ApiError` from `foundation/http`, an `UploadHttpError`, and a hand-rolled `{ status: 503 }` all
interoperate without this slice depending on the HTTP layer. No status ⇒ `0` ⇒ transient under the
default policy, which is the right default for the generic case: a `TypeError` from a dropped connection
retries, a deliberate `400` does not.

A CANCELLED CALL IS NEVER RETRIED. `isAbortError` short-circuits before the retry decision, plus a direct
`signal.aborted` check for work that rejects with something else after an abort. Retrying through a
cancel would make every cancel button a lie — the user's intent outranks the policy.

Non-obvious decisions:
- THE BACKOFF WAIT IS ABORTABLE. A 30s cap with a non-abortable sleep means a cancel is ignored for up to
  30s; the wait resolves early on abort and the loop re-checks `signal.aborted` immediately after.
- The rethrow goes through `toError`, which passes a real `Error` through BY IDENTITY (an `ApiError` stays
  an `ApiError`, subclass intact) and only normalizes a non-`Error` throw. The caller is therefore
  guaranteed an `Error` in `catch` without losing what was actually thrown.
- `fn` receives the 1-based attempt number — enough for logging or an attempt-tagged idempotency key
  without the caller keeping a counter alongside.

## Notes on `Timeout.ts`

The deadline primitive `foundation/resilience` does not have. That slice models RETRIES over HTTP statuses
(`shouldRetry(policy, count, status)` · `computeRetryDelay`) and deliberately owns no timeout, so every
caller needing "fail if this takes longer than N ms" had to hand-roll one. This is the shared
implementation; retry and timeout stay orthogonal, and a caller wanting both composes them (`retryAsync`
around `withTimeout`).

THE TIMER MUST DIE ON EVERY EXIT PATH, which is the entire reason this is a shared primitive rather than
four lines inlined per call site. A pending `setTimeout` is a live handle: in node it keeps the event loop
alive (a CLI that finished its work hangs until the longest deadline elapses), and in a browser it pins
every closure it captures — the promise, its result, whatever the callback closes over — for the full
duration. A fast-resolving call under a 30s deadline therefore leaks for 30s unless the timer is cleared,
and the leak scales with request volume. So `cleanup` runs on resolve, on reject, on abort, and on the
deadline itself; the test asserts `vi.getTimerCount() === 0` on both settle paths.

Non-obvious decisions:
- A non-positive or non-finite `ms` means NO DEADLINE, matching `WorkerClient`'s reading, rather than
  "expire immediately". `withTimeout(p, config.timeoutMs ?? 0)` then degrades to a plain pass-through
  instead of failing every call, which is the safer wrong-config behaviour.
- `onTimeout` exists because rejecting the caller does NOT stop the underlying work (see `Abort.ts`).
  It is the hook where you abort the real operation — `onTimeout: () => controller.abort()`.
- A THROW FROM `onTimeout` IS SWALLOWED. It fires while the timeout rejection is being built; letting it
  escape would replace a precise `TimeoutError` with an unrelated failure from a cleanup hook, and the
  caller would never learn the deadline was the actual cause.

## Notes on `UseAbortableRequest.ts`

Runs a call on demand and keeps only the latest answer: a newer `run` aborts the call in flight and drops its late
result, and disposing the scope aborts it too. A rejection that is not an abort reads as that run's failure, passed
to `failure` as thrown. {@link useAbortableResource} is the same state, run by a source.
```ts
const save = useAbortableRequest((signal, name: string) => client.put('/me', { name }, { signal, decode }));
if ((await save.run(name.value)) !== null) close();
```

## Notes on `UseAbortableResource.ts`

Loads a value for `source` and keeps only the latest answer: a changed source or a `reload()` aborts the load in
flight and drops its late result, and disposing the scope aborts it too. It loads at once and on every source change,
and never while a server renders.
A rejection that is not an abort reads as that load's failure, passed to `failure` as thrown.
```ts
const { value, failure, isPending } = useAbortableResource(
  () => props.userId,
  (id, signal) => client.get(`/users/${id}`, { signal, decode }),
);
```

## Notes on `UseThrottleHandler.ts`

Throttle a DOM event handler. First call in a `throttleMs` window fires; subsequent
within the window are swallowed via `event.preventDefault()`. When `throttleMs` is
`undefined`, the handler passes through unchanged. Use to prevent rapid-fire
gestures (double-clicks, double-submits, repeated touches) without wiring
timer state in the consumer.

It matches the `throttleMs` prop of the button family.

`throttleMs` may be a ref or getter and is read per event. `handler` is captured at
setup (a function argument cannot double as a getter) — wrap it when the
callee must stay live: `useThrottleHandler((e) => props.onClick?.(e), throttleMs)`.

## Notes on `index.ts`

async — foundation seam. The promise-combinator layer: deadlines, cancellation, bounded concurrency,
retry, rate shaping. Dependency-free beyond two sibling foundation slices (`errors` · `resilience`), with
no Vue, no DOM and no HTTP vocabulary, so every helper is node-testable and usable from any layer.

WHY THIS SLICE EXISTS: these primitives were being hand-rolled per call site. A per-call deadline had no
shared home because `foundation/resilience` has no timeout, and `foundation/uploads`' `UploadQueue` wrote
its own concurrency pool. Both were correct; neither should have had to. `withTimeout` and `pLimit` are
those two, extracted and tested once.

SCOPE BOUNDARY WITH `foundation/resilience`: that slice owns the retry POLICY — how many attempts, how the
delay grows, what counts as transient (`RetryPolicy` · `computeRetryDelay` · `shouldRetry`). This slice
owns EXECUTION — the loop, the abortable wait, the deadline, the pool. `retryAsync` therefore delegates
every decision and every delay to `resilience` and computes none of its own; changing backoff behaviour
means editing that slice, never this one.

ERROR IDENTITY IS NAME-KEYED, NOT CLASS-KEYED. `TimeoutError` and `AbortError` set the same `name`s the
platform uses (`AbortSignal.timeout()` · `fetch`'s abort), so `isTimeoutError` / `isAbortError` from
`foundation/errors` recognize both ours and the platform's. Consumers should use those recognizers rather
than `instanceof` — an abort that originates in `fetch` is a `DOMException` and would fail the class check.

NOT ADOPTED BY `uploads` (yet): `UploadQueue`'s private pool predates `pLimit` and is untouched here.
The two are behaviourally equivalent for the scheduling part, but the queue's pool is entangled with
per-item status, cancellation, and progress — a swap is a real refactor with real test surface, not a
drop-in, and it belongs in a pass that owns that file.
