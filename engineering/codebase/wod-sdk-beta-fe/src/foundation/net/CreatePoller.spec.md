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
  clears only the caller's. `refreshOnResume` (default on) polls at once when the last reason clears.
- `immediate` polls at once on start; `autoStart: false` waits for `start()`. A restart after `stop()` begins clean.
- Always call `stop()`: a live poller holds a timer and two listeners. `usePolling` does it on scope disposal.

## Ending the loop

| Option | Effect |
|---|---|
| `until(result)` | Runs after each poll that returned. `true` stops the poller (`stopped`). A poll that threw or was aborted does not run it; a throwing `until` goes to `onError` and the loop continues |
| `deadlineMs` | A wall-clock budget from `start()`, pauses included: when it elapses the poller stops, aborts a poll in flight and calls `onDeadline` once. A restart arms a new budget |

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
finishes and the next gap uses it; a paused or stopped poller stays so. A negative or non-finite `ms` is ignored.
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
