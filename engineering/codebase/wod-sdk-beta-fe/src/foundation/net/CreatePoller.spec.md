# Poller

Source: [CreatePoller.ts](CreatePoller.ts), [UsePolling.ts](hooks/UsePolling.ts), [Liveness.ts](Liveness.ts).

Public import: `import { createPoller, usePolling, PollerState } from '@wod-sdk-beta/fe/foundation/net';`.

Observer failures and sequential scheduling are in [ConnectionLifetimes.spec.md](ConnectionLifetimes.spec.md).

## Contract

- `createPoller(fn, options?)` repeats `fn` and returns `{ state, start, pause, resume, stop, setInterval }`.
  `intervalMs` (default 30000) is the gap between the end of one poll and the start of the next: ticks never overlap
  and a slow backend is polled less often, not more.
- `fn(signal)` is called with an `AbortSignal` and may return a promise, which is awaited. A zero-argument `fn` still
  works. The signal aborts on `stop()` and on the caller's `pause()`; it does not abort when the tab hides or the
  browser goes offline. A poll that ignores the signal is still waited for, and its late result or failure is dropped:
  `until` and `onError` are not called for it.
- An error thrown or rejected by `fn` goes to `onError` and the loop continues.
- The poller suspends while the tab is hidden (`pauseWhenHidden`) or the browser is offline (`pauseWhenOffline`), both
  on by default; `state` is `paused` for any of the three reasons (the caller's, hidden, offline) and `resume()`
  clears only the caller's. `refreshOnResume` (default on) polls at once when the last reason clears; when the poll the
  pause aborted still runs, the new one starts as soon as that one settles. A restart does the same.
- `immediate` polls at once on start; `autoStart: false` waits for `start()`. A restart after `stop()` begins clean.
- Always call `stop()`: a live poller holds a timer and two listeners. `usePolling` does it on scope disposal.

## Ending the loop

| Option          | Effect                                                                                                                                                                                 |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `until(result)` | Runs after each poll that returned. `true` stops the poller (`stopped`). A poll that threw or was aborted does not run it; a throwing `until` goes to `onError` and the loop continues |
| `deadlineMs`    | A wall-clock budget from `start()`, pauses included: when it elapses the poller stops, aborts a poll in flight and calls `onDeadline` once. A restart arms a new budget                |

```ts
const poller = createPoller((signal) => readJob(id, { signal }), {
  intervalMs: 2_000,
  until: (job) => (job as Job).status !== 'running',
  deadlineMs: 120_000,
  onDeadline: () => notifyTimeout(),
});
```

## Backoff

`backoff` is a `RetryPolicy` from `foundation/resilience` (strategy, base delay, cap, jitter). After a failed poll
(`fn` threw or rejected) the next gap is that policy's delay for the failure count, and never below `intervalMs`; one
good poll, a `stop()` or a restart returns the gap to `intervalMs`. Without `backoff` a failure does not change the
gap. `maxRetries` of the policy is not used: a poller does not give up on failures.

## Retuning

`poller.setInterval(ms)` replaces the gap. A pending tick is re-armed from now with the new gap; a poll in flight
finishes and the next gap uses it; a paused or stopped poller stays so. A negative or non-finite `ms` is ignored,
and such an `intervalMs` at creation reads as the default. A gap above 24.8 days, the longest a timer can wait, is cut
to that.
`usePolling(fn, options)` calls it when `options.intervalMs` changes instead of rebuilding the poller, so a manual
`pause()` or `stop()` survives the change. `fn` is read fresh on each tick, so a ref whose target changes needs no
rebuild; every other option is read once when the loop is built: on mount inside a component, at once in an
`effectScope` or a Pinia setup store (`onClientReady`), never on the server.

## Verification

[CreatePoller.test.ts](../../../tests/unit/foundation/net/CreatePoller.test.ts) covers the signal, `until`, the
deadline, backoff and `setInterval`;
[UsePolling.dom.test.ts](../../../tests/unit/foundation/net/UsePolling.dom.test.ts) covers the hook, including
retuning without a rebuild; [runtime units](../../../tests/unit/foundation/browser/RuntimeLifetimes.test.ts) cover
suspension and observer failures.

## Notes on `CreatePoller.ts`

Interval polling that stops burning quota when nobody is looking.

WHY A HIDDEN TAB MUST NOT POLL: a background tab is invisible, not closed. A 10-second poll left running
across a workday is thousands of requests nobody will ever see the result of — paid for in the user's
battery, the user's mobile data, and the API's rate limit, which is then unavailable to the tab the user is
actually looking at. Browsers throttle background timers, but throttling is not stopping: the requests
still go out, just less punctually. So this suspends on `visibilitychange` and, by default, refreshes
immediately on return, since data that went stale while hidden is the first thing the returning user reads.

WHY OFFLINE MUST NOT POLL: every tick during an outage is a guaranteed failure. Left running it produces a
stream of errors that drowns the log, trips error-rate alerting, and — where the poll feeds a UI — flickers
a failure banner on a schedule. Suspending costs nothing, because the `online` event fires the moment there
is anything to poll for.

SUSPENSION IS REASON-COUNTED, NOT A BOOLEAN, and this is the non-obvious part. Three independent things can
suspend the poller — the caller's `pause()`, a hidden tab, an offline browser — and with one flag they
overwrite each other: the tab regains focus, clears the flag, and silently resumes a poller the CALLER
paused, which is a real bug (a modal that paused polling reopens to a poller running behind it). A set of
reasons makes the rule exact: the poller ticks only when the set is empty, and `resume()` clears only the
caller's reason.

TICKS DO NOT OVERLAP. Scheduling is a `setTimeout` CHAIN, re-armed after each run settles, not a
`setInterval`. With an interval, a poll slower than its period stacks: requests overlap, responses arrive
out of order, and the slowest response wins the UI — worse the more congested the network is, which is
exactly when it hurts. The chain makes `intervalMs` the gap BETWEEN runs, so a slow backend degrades to
polling less often instead of DDoSing itself.

THE POLL GETS A SIGNAL, AND THE LOOP CAN END ITSELF. `stop()` and the caller's `pause()` abort the poll in
flight, so its answer cannot land after the owner is gone; a poll that ignores the signal is still waited for
and its result dropped. `until(result)` stops the loop on a final outcome, `deadlineMs` bounds the whole run
in wall time, and `backoff` stretches the gap after consecutive failed polls by the resilience policy.

CONNECTIVITY IS READ THROUGH `Liveness.ts`, whose header explains why this slice has a non-Vue reader at
all instead of `foundation/device`'s `useOnlineStatus`.
