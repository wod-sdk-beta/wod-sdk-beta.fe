// Interval polling that waits while the tab is hidden or offline, and never overlaps ticks.

import { MaxTimerMs } from '../async/Sleep';
import { DocumentVisibility } from '../dom/enums/DocumentVisibility';
import { DomEvent } from '../dom/enums/DomEvent';
import { toError } from '../errors';

import { computeRetryDelay, type RetryPolicy } from '../resilience';

import { readOnlineStatus, subscribeOnline } from '../device/OnlineStatus';

/** The default gap between polls. */
const DefaultIntervalMs = 30_000;

/** Defines why a poller is suspended; a set of them, so one reason cannot overwrite another. */
const SuspendReason = {
  /** Refers to the caller's own `pause()`. Cleared only by `resume()`. */
  Manual: 'manual',
  /** Refers to a hidden tab. Cleared by `visibilitychange`. */
  Hidden: 'hidden',
  /** Refers to an offline browser. Cleared by the `online` event. */
  Offline: 'offline',
} as const;

type SuspendReason = (typeof SuspendReason)[keyof typeof SuspendReason];

/** Defines what a poller is doing right now. */
export const PollerState = {
  /** Refers to a poller created but not started. */
  Idle: 'idle',
  /** Refers to a poller with a tick scheduled or running. */
  Running: 'running',
  /** Refers to a started poller held by at least one suspend reason — paused, hidden, or offline. */
  Paused: 'paused',
  /** Refers to a stopped poller: timers cleared, listeners detached, restartable with `start()`. */
  Stopped: 'stopped',
} as const;

export type PollerState = (typeof PollerState)[keyof typeof PollerState];

/** The work a poller repeats; `signal` aborts when the poller stops or is paused. A returned promise is awaited. */
export type PollFn = (signal: AbortSignal) => unknown;

/** Configures a {@link createPoller} call. Every member is optional. */
export interface PollerOptions {
  /** The gap (ms) between the end of one poll and the start of the next. Default `30000`. */
  readonly intervalMs?: number;

  /** Whether to start polling immediately on creation. Default `true`; `false` waits for `start()`. */
  readonly autoStart?: boolean;

  /** Whether to run one poll at once on start, rather than after the first interval. Default `false`. */
  readonly immediate?: boolean;

  /** Whether to suspend while the tab is hidden. Default `true`. */
  readonly pauseWhenHidden?: boolean;

  /** Whether to suspend while the browser reports no network link. Default `true`. */
  readonly pauseWhenOffline?: boolean;

  /** Whether returning from a suspension polls at once, true by default. */
  readonly refreshOnResume?: boolean;

  /** Stops the poller after a poll whose result satisfies this; the loop ends in `stopped`. */
  readonly until?: (result: unknown) => boolean;

  /** The wall-clock budget (ms) of one run from `start()`; the poller then stops and calls `onDeadline`. */
  readonly deadlineMs?: number;

  /** Fires once when `deadlineMs` ends the run. */
  readonly onDeadline?: () => void;

  /** Stretches the gap after consecutive failed polls by this policy, never below `intervalMs`. */
  readonly backoff?: RetryPolicy;

  /** Hears a thrown or rejected poll; the loop goes on. */
  readonly onError?: (error: Error) => void;

  /** Fires on every state transition — the seam for a "paused (offline)" indicator. */
  readonly onStateChange?: (state: PollerState) => void;
}

/** Controls a running poll loop. */
export interface Poller {
  /** The current state. `paused` covers all three suspend reasons. */
  readonly state: PollerState;

  /** Starts (or restarts) polling. A no-op while already running. */
  start(): void;

  /** Suspends polling until `resume()`. Independent of the automatic hidden / offline suspensions. */
  pause(): void;

  /** Replaces the gap (ms) between polls; a pending tick is re-armed, and a paused or stopped poller stays so. */
  setInterval(ms: number): void;

  /** Clears the caller's suspension. Polling stays suspended while the tab is hidden or the browser offline. */
  resume(): void;

  /** Stops polling, clears the pending timer, and detaches the visibility and connectivity listeners. Idempotent. */
  stop(): void;
}

/** Reads `document.visibilityState`, defaulting to visible where there is no document (SSR) or the read throws. */
function readHidden(): boolean {
  try {
    if (typeof document === 'undefined') return false;
    return document.visibilityState === DocumentVisibility.Hidden;
  } catch {
    return false;
  }
}

/** Reports the hidden state on each `visibilitychange`, and does nothing without a `document`. */
function subscribeVisibility(listener: (hidden: boolean) => void): () => void {
  if (typeof document === 'undefined') return () => undefined;

  const target = document;
  const onChange = (): void => listener(readHidden());
  target.addEventListener(DomEvent.VisibilityChange, onChange);

  let detached = false;
  return () => {
    if (detached) return;
    detached = true;
    target.removeEventListener(DomEvent.VisibilityChange, onChange);
  };
}

/**
 * Creates a poller that repeats `fn`, suspended while the tab is hidden or the browser offline.
 * @remarks Never throws: a failed poll goes to `onError` and the loop continues.
 * @param fn - The work; a promise is awaited before the next tick.
 * @param options - Interval, suspension and hooks.
 * @returns The poller; call `stop` when done.
 */
export function createPoller(fn: PollFn, options: PollerOptions = {}): Poller {
  const {
    intervalMs: initialIntervalMs = DefaultIntervalMs,
    autoStart = true,
    immediate = false,
    pauseWhenHidden = true,
    pauseWhenOffline = true,
    refreshOnResume = true,
    until,
    deadlineMs,
    onDeadline,
    backoff,
    onError,
    onStateChange,
  } = options;

  const suspended = new Set<SuspendReason>();

  let state: PollerState = PollerState.Idle;
  // `NaN` or a negative gap would poll without a pause.
  let intervalMs = initialIntervalMs >= 0 ? initialIntervalMs : DefaultIntervalMs;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let deadlineTimer: ReturnType<typeof setTimeout> | undefined;
  let controller: AbortController | undefined;
  let failures = 0;
  let nextDelayMs = 0;
  let previousBackoffMs = 0;
  let running = false;
  let inFlight = false;
  /** Whether a poll was asked for while a dropped one was still settling. */
  let isPollDue = false;
  let unsubscribeVisibility: (() => void) | undefined;
  let unsubscribeOnline: (() => void) | undefined;

  /** Publishes a state transition, skipping no-op repeats. */
  const setState = (next: PollerState): void => {
    if (state === next) return;
    state = next;
    try {
      onStateChange?.(next);
    } catch (error) {
      try {
        onError?.(toError(error));
      } catch {
        /* Observer failures do not interrupt scheduling. */
      }
    }
  };

  /** Clears the pending tick, if any. Never touches the listeners — suspension keeps them. */
  const clearPending = (): void => {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
  };

  /** Arms the next tick. Refuses while stopped or suspended, which is what makes every suspend path a one-liner. */
  const scheduleNext = (): void => {
    if (!running || suspended.size > 0 || timer !== undefined) return;
    const delay = Math.min(Math.max(intervalMs, nextDelayMs), MaxTimerMs);
    timer = setTimeout(() => {
      timer = undefined;
      void tick();
    }, delay);
  };

  /** Widens the next gap after a failed poll and restores it after a good one. */
  const recordOutcome = (failed: boolean): void => {
    if (!failed) {
      failures = 0;
      nextDelayMs = 0;
      previousBackoffMs = 0;
      return;
    }
    failures += 1;
    if (backoff === undefined) return;
    try {
      nextDelayMs = computeRetryDelay(backoff, Math.min(failures, 30), previousBackoffMs);
      previousBackoffMs = nextDelayMs;
    } catch {
      nextDelayMs = 0;
    }
  };

  /** Runs one poll and re-arms — the chain that replaces `setInterval`. */
  async function tick(): Promise<void> {
    if (!running || suspended.size > 0) return;
    if (inFlight) {
      isPollDue = true;
      return;
    }

    inFlight = true;
    isPollDue = false;
    const own = new AbortController();
    controller = own;
    let result: unknown;
    let failed = false;
    try {
      result = await fn(own.signal);
    } catch (error) {
      // An answer that arrives after the owner aborted is dropped, its failure included.
      if (!own.signal.aborted) {
        failed = true;
        try {
          onError?.(toError(error));
        } catch {
          // Swallowed by contract: a throwing error handler must not break the loop it was told about.
        }
      }
    } finally {
      inFlight = false;
      if (controller === own) controller = undefined;
    }

    if (!own.signal.aborted) {
      recordOutcome(failed);
      if (!failed && until !== undefined) {
        let done = false;
        try {
          done = until(result);
        } catch (error) {
          try {
            onError?.(toError(error));
          } catch {
            // Same contract as above.
          }
        }
        if (done) {
          poller.stop();
          return;
        }
      }
    }

    // Checked again after the await, since a stopped or suspended poller must not arm a timer.
    if (own.signal.aborted && isPollDue) void tick();
    else scheduleNext();
  }

  /** Adds a suspend reason and parks the loop. */
  const suspend = (reason: SuspendReason): void => {
    if (suspended.has(reason)) return;
    suspended.add(reason);
    clearPending();
    if (reason === SuspendReason.Manual) controller?.abort();
    if (running) setState(PollerState.Paused);
  };

  /** Removes a suspend reason and, once none remain, resumes — immediately when `refreshOnResume`. */
  const unsuspend = (reason: SuspendReason): void => {
    if (!suspended.delete(reason)) return;
    if (!running || suspended.size > 0) return;

    setState(PollerState.Running);
    if (refreshOnResume) void tick();
    else scheduleNext();
  };

  /** Attaches the visibility and connectivity listeners and seeds the matching suspend reasons. */
  const attachEnvironment = (): void => {
    if (pauseWhenHidden) {
      if (readHidden()) suspended.add(SuspendReason.Hidden);
      unsubscribeVisibility = subscribeVisibility((hidden) => {
        if (hidden) suspend(SuspendReason.Hidden);
        else unsuspend(SuspendReason.Hidden);
      });
    }

    if (pauseWhenOffline) {
      if (!readOnlineStatus()) suspended.add(SuspendReason.Offline);
      unsubscribeOnline = subscribeOnline((online) => {
        if (online) unsuspend(SuspendReason.Offline);
        else suspend(SuspendReason.Offline);
      });
    }
  };

  /** Detaches both environment listeners. Idempotent. */
  const detachEnvironment = (): void => {
    unsubscribeVisibility?.();
    unsubscribeVisibility = undefined;
    unsubscribeOnline?.();
    unsubscribeOnline = undefined;
  };

  const poller: Poller = {
    get state() {
      return state;
    },

    start(): void {
      if (running) return;
      running = true;
      // A restart drops stale suspend reasons, whose clearing events have already fired.
      suspended.clear();
      failures = 0;
      nextDelayMs = 0;
      previousBackoffMs = 0;
      if (deadlineMs !== undefined) {
        deadlineTimer = setTimeout(
          () => {
            deadlineTimer = undefined;
            poller.stop();
            try {
              onDeadline?.();
            } catch (error) {
              try {
                onError?.(toError(error));
              } catch {
                // Same contract as above.
              }
            }
          },
          Math.min(deadlineMs, MaxTimerMs),
        );
      }
      attachEnvironment();

      if (suspended.size > 0) {
        setState(PollerState.Paused);
        return;
      }

      setState(PollerState.Running);
      if (immediate) void tick();
      else scheduleNext();
    },

    setInterval(ms: number): void {
      if (!Number.isFinite(ms) || ms < 0) return;
      intervalMs = ms;
      if (timer === undefined) return;
      clearPending();
      scheduleNext();
    },

    pause(): void {
      suspend(SuspendReason.Manual);
    },

    resume(): void {
      unsuspend(SuspendReason.Manual);
    },

    stop(): void {
      if (!running && state === PollerState.Stopped) return;
      running = false;
      clearPending();
      if (deadlineTimer !== undefined) clearTimeout(deadlineTimer);
      deadlineTimer = undefined;
      controller?.abort();
      failures = 0;
      nextDelayMs = 0;
      detachEnvironment();
      suspended.clear();
      setState(PollerState.Stopped);
    },
  };

  if (autoStart) poller.start();

  return poller;
}
