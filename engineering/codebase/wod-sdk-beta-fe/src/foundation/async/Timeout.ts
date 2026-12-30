// A deadline for any promise, whose timer is cleared on every exit path.

import { abortErrorFor, abortable } from './Abort';
import { MaxTimerMs } from './Sleep';

/** The deadline error, named like `AbortSignal.timeout()`'s so `isTimeoutError` recognizes it. */
export class TimeoutError extends Error {
  /** Creates a deadline error. */
  constructor(message = 'The operation timed out.', options?: ErrorOptions) {
    super(message, options);
    this.name = 'TimeoutError';
  }
}

/** Configures a {@link withTimeout} call. Every member is optional. */
export interface WithTimeoutOptions {
  /** Cancels the wait early, rejecting with an `AbortError`. Honoured synchronously when already aborted. */
  readonly signal?: AbortSignal;

  /** Runs at the deadline, before the rejection, to stop the work behind it; its own throw is swallowed. */
  readonly onTimeout?: () => void;

  /** Overrides the rejection message. Defaults to `Operation timed out after {ms}ms`. */
  readonly message?: string;
}

/**
 * Rejects with {@link TimeoutError} when `promise` has not settled within `ms`; the work keeps running.
 * @remarks A non-positive or non-finite `ms` sets no deadline.
 */
export function withTimeout<T>(promise: PromiseLike<T>, ms: number, options: WithTimeoutOptions = {}): Promise<T> {
  const { signal, onTimeout, message } = options;

  if (!Number.isFinite(ms) || ms <= 0) return abortable(promise, signal);
  if (signal?.aborted === true) return abortable(promise, signal);

  return new Promise<T>((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let abortListener: (() => void) | undefined;

    /** The single teardown every exit path runs: kill the timer, detach the listener, both idempotent. */
    const cleanup = (): void => {
      if (timer !== undefined) {
        clearTimeout(timer);
        timer = undefined;
      }
      if (signal !== undefined && abortListener !== undefined) {
        signal.removeEventListener('abort', abortListener);
        abortListener = undefined;
      }
    };

    timer = setTimeout(
      () => {
        // Already fired — blank the handle first so `cleanup` does not clear a dead timer.
        timer = undefined;
        cleanup();
        try {
          onTimeout?.();
        } catch {
          // Swallowed by contract: a failing cleanup hook must not replace the timeout as the reported cause.
        }
        reject(new TimeoutError(message ?? `Operation timed out after ${ms}ms`));
      },
      Math.min(ms, MaxTimerMs),
    );

    if (signal !== undefined) {
      const listener = (): void => {
        cleanup();
        reject(abortErrorFor(signal));
      };
      abortListener = listener;
      signal.addEventListener('abort', listener, { once: true });
    }

    void Promise.resolve(promise).then(
      (value) => {
        cleanup();
        resolve(value);
      },
      (error: unknown) => {
        cleanup();
        reject(error);
      },
    );
  });
}
