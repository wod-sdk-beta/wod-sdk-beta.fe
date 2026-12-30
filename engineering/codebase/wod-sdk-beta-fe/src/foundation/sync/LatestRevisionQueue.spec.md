# Latest-revision queue

Source: [LatestRevisionQueue.ts](LatestRevisionQueue.ts).

`LatestRevisionQueue` serializes revisioned writes: one `write` runs at a time, work queued meanwhile collapses to the
latest snapshot, and each send carries the revision the previous acknowledgement returned. A failure keeps the work
for `retry()` and reports `offline`, or `conflict` when `isConflict` recognizes it; `stop()` aborts the send in flight
and reports nothing further. A `push` or `retry()` made inside `onStatus` starts the next send; an `onStatus` that
throws is reported on its own and the queue goes on.

Each send gets one `AbortSignal` that fires on `stop()` or after `timeoutMs` (default 15 000 ms). The signal is built
from `combineSignals` (`foundation/async`) and a `setTimeout` that aborts with a `TimeoutError` `DOMException`,
cleared with the signal listener in a `finally`. It does not use `AbortSignal.any` or `AbortSignal.timeout`, which
throw on Safari before 17.4 and would have failed every send as `offline`. A `write` should reject with the signal's
reason (as `fetch` does), so the status detail carries the `TimeoutError`.

[LatestRevisionQueue.test.ts](../../../tests/unit/foundation/sync/LatestRevisionQueue.test.ts) verifies collapsing,
retry and conflicts, sends without the two `AbortSignal` statics, the timeout and timer cleanup.
