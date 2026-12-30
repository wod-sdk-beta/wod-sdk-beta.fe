// Holds the reconnect timer and attempt count; delay and budget come from `foundation/resilience`.

import { MaxTimerMs } from '../async/Sleep';
import { BackoffStrategy, JitterStrategy, computeRetryDelay, shouldRetry, type RetryPolicy } from '../resilience';

/** The status handed to `shouldRetry` for a transport-level drop — `resilience`'s "network / unknown" code. */
const TransportFailureStatus = 0;

/** Unbounded exponential reconnects from 1s to 30s with equal jitter, so a drop never retries at once. */
export const DefaultReconnectPolicy: RetryPolicy = {
  maxRetries: Number.POSITIVE_INFINITY,
  backoff: BackoffStrategy.Exponential,
  baseDelayMs: 1_000,
  maxDelayMs: 30_000,
  jitter: JitterStrategy.Equal,
};

/** Configures a {@link createReconnectScheduler} instance. Every member is optional. */
export interface ReconnectSchedulerOptions {
  /** Retry policy driving the delays, or `false` to disable reconnection. Default {@link DefaultReconnectPolicy}. */
  readonly retry?: RetryPolicy | false;

  /** The randomness feeding jitter — injectable so a test can pin an exact delay. Default `Math.random`. */
  readonly random?: () => number;

  /** Fires when an attempt is armed, before the wait — the seam for logging "reconnecting in 4s (attempt 3)". */
  readonly onScheduled?: (attempt: number, delayMs: number) => void;
}

/** Schedules reconnection attempts with `foundation/resilience` backoff, at most one in flight. */
export interface ReconnectScheduler {
  /** The number of consecutive attempts armed since the last {@link ReconnectScheduler.reset}. */
  readonly attempts: number;

  /** The delay (ms) of the attempt currently waiting, or `undefined` when none is pending. */
  readonly pendingDelayMs: number | undefined;

  /**
   * Arms the next attempt after the policy's delay.
   * @param run - Runs after the delay unless `cancel` comes first.
   * @returns `true` when an attempt is pending, `false` when disabled or out of budget.
   */
  schedule(run: () => void): boolean;

  /** Zeroes the attempt counter after a successful connection, so the next drop starts from the base delay again. */
  reset(): void;

  /** Cancels a pending attempt and clears its timer. Idempotent, and safe when nothing is pending. */
  cancel(): void;
}

/**
 * Creates the reconnect scheduler, with at most one pending attempt.
 * @param options - Retry policy, randomness and scheduling.
 * @returns The scheduler; call `cancel` when the transport closes.
 */
export function createReconnectScheduler(options: ReconnectSchedulerOptions = {}): ReconnectScheduler {
  const { retry = DefaultReconnectPolicy, random = Math.random, onScheduled } = options;

  let attempts = 0;
  let previousDelayMs = 0;
  let pendingDelayMs: number | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  return {
    get attempts() {
      return attempts;
    },

    get pendingDelayMs() {
      return pendingDelayMs;
    },

    schedule(run: () => void): boolean {
      if (retry === false) return false;
      // The stacking guard: at most one timer. Reporting `true` is correct, since an attempt is pending.
      if (timer !== undefined) return true;
      if (!shouldRetry(retry, attempts, TransportFailureStatus)) return false;

      const attempt = attempts + 1;
      const delayMs = Math.min(computeRetryDelay(retry, attempt, previousDelayMs, random), MaxTimerMs);

      attempts = attempt;
      previousDelayMs = delayMs;
      pendingDelayMs = delayMs;

      timer = setTimeout(() => {
        // Cleared before `run`, so a failing run can schedule again.
        timer = undefined;
        pendingDelayMs = undefined;
        run();
      }, delayMs);

      onScheduled?.(attempt, delayMs);
      return true;
    },

    reset(): void {
      attempts = 0;
      previousDelayMs = 0;
    },

    cancel(): void {
      if (timer !== undefined) {
        clearTimeout(timer);
        timer = undefined;
      }
      pendingDelayMs = undefined;
    },
  };
}
