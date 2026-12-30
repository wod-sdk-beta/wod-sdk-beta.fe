// Rate shaping for async calls; a superseded caller gets the latest result, so no promise is left unsettled.

import { AbortError } from './Abort';
import { deferred, type Deferred } from './Deferred';
import { MaxTimerMs } from './Sleep';

/** A trailing-edge debounced async function, plus the cancel that makes it unmount-safe. */
export interface DebouncedAsync<TArgs extends Array<unknown>, TResult> {
  /** Schedules an invocation `ms` from now, replacing any pending one. Resolves with the latest invocation's result. */
  (...args: TArgs): Promise<TResult>;

  /** Drops the pending invocation and rejects parked callers with an `AbortError`. Safe to call when idle. */
  readonly cancel: () => void;
}

/** A leading-edge throttled async function, plus the cancel that makes it unmount-safe. */
export interface ThrottledAsync<TArgs extends Array<unknown>, TResult> {
  /** Invokes immediately when the window is open; otherwise returns the in-flight window's promise. */
  (...args: TArgs): Promise<TResult>;

  /** Closes the current window early and clears its timer. Safe to call when idle. */
  readonly cancel: () => void;
}

/**
 * Debounces an async function on the trailing edge; every caller of a burst gets the one call's result.
 * @remarks Call `cancel()` on unmount.
 */
export function debounceAsync<TArgs extends Array<unknown>, TResult>(
  fn: (...args: TArgs) => PromiseLike<TResult> | TResult,
  ms: number,
): DebouncedAsync<TArgs, TResult> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let waiters: Array<Deferred<TResult>> = [];
  let nextCall: { readonly args: TArgs } | undefined;

  /** Fires the trailing invocation and answers every caller parked behind it. */
  const invoke = (): void => {
    timer = undefined;
    const call = nextCall;
    const parked = waiters;
    // Reset before awaiting, so a call made while `fn` runs belongs to the next window.
    nextCall = undefined;
    waiters = [];
    if (call === undefined) return;

    void (async (): Promise<void> => {
      try {
        const result = await fn(...call.args);
        for (const waiter of parked) waiter.resolve(result);
      } catch (error) {
        for (const waiter of parked) waiter.reject(error);
      }
    })();
  };

  const debounced = (...args: TArgs): Promise<TResult> => {
    nextCall = { args };
    const waiter = deferred<TResult>();
    waiters.push(waiter);

    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(invoke, Math.min(ms, MaxTimerMs));
    return waiter.promise;
  };

  return Object.assign(debounced, {
    cancel: (): void => {
      if (timer !== undefined) {
        clearTimeout(timer);
        timer = undefined;
      }
      const parked = waiters;
      waiters = [];
      nextCall = undefined;
      for (const waiter of parked) waiter.reject(new AbortError('Debounced call cancelled.'));
    },
  });
}

/**
 * Throttles an async function on the leading edge; calls inside the window get the leading call's promise.
 * @remarks The window reopens `ms` after the leading call, settled or not; call `cancel()` on unmount.
 */
export function throttleAsync<TArgs extends Array<unknown>, TResult>(
  fn: (...args: TArgs) => PromiseLike<TResult> | TResult,
  ms: number,
): ThrottledAsync<TArgs, TResult> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let inFlight: Promise<TResult> | undefined;

  const throttled = (...args: TArgs): Promise<TResult> => {
    if (inFlight !== undefined) return inFlight;

    // The async wrapper turns a synchronous throw into a rejection.
    const started = (async (): Promise<TResult> => fn(...args))();
    inFlight = started;

    timer = setTimeout(
      () => {
        timer = undefined;
        inFlight = undefined;
      },
      Math.min(ms, MaxTimerMs),
    );

    return started;
  };

  return Object.assign(throttled, {
    cancel: (): void => {
      if (timer !== undefined) {
        clearTimeout(timer);
        timer = undefined;
      }
      inFlight = undefined;
    },
  });
}
