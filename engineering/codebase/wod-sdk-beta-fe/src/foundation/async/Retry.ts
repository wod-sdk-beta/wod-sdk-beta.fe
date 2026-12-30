// Retries an async call under the `foundation/resilience` policy; a cancellation is never retried.

import { isAbortError, toError } from '../errors';
import { readErrorStatus } from '../errors/ErrorStatus';
import { DefaultRetryPolicy, computeRetryDelay, shouldRetry, type RetryPolicy } from '../resilience';

import { abortErrorFor, abortable } from './Abort';
import { sleep } from './Sleep';

/** Reads `signal.aborted` afresh, since TypeScript keeps it narrowed across an `await`. */
function isAborted(signal: AbortSignal | undefined): boolean {
  return signal?.aborted === true;
}

/** Configures a {@link retryAsync} call. */
export interface RetryAsyncOptions {
  /** The policy driving the decision and the delays. Defaults to `DefaultRetryPolicy` from `foundation/resilience`. */
  readonly policy?: RetryPolicy;

  /** Cancels the retry loop, even mid-backoff. Rejects with an `AbortError`; an in-flight attempt is not recalled. */
  readonly signal?: AbortSignal;
}

/**
 * Runs `fn` with a 1-based attempt number, retrying transient failures and rejecting with the last one.
 * @remarks `fn` must be safe to call again; wrap it in `withTimeout` to give each attempt a deadline.
 */
export async function retryAsync<T>(
  fn: (attempt: number) => PromiseLike<T> | T,
  options: RetryAsyncOptions = {},
): Promise<T> {
  const policy = options.policy ?? DefaultRetryPolicy;
  const signal = options.signal;

  /** Failures so far — `shouldRetry`'s `failureCount`, and one less than the next attempt's number. */
  let failures = 0;
  /** The previous delay, which decorrelated jitter needs to walk forward. */
  let previousDelayMs = 0;

  for (;;) {
    if (signal !== undefined && isAborted(signal)) throw abortErrorFor(signal);

    try {
      return await abortable(Promise.resolve(fn(failures + 1)), signal);
    } catch (caught) {
      // Cancellation outranks the policy, whether the call rejected with an abort or with something else.
      if (isAbortError(caught)) throw toError(caught);
      if (signal !== undefined && isAborted(signal)) throw abortErrorFor(signal);

      const status = readErrorStatus(caught);
      if (!shouldRetry(policy, failures, status)) throw toError(caught);

      const attempt = failures + 1;
      const delayMs = computeRetryDelay(policy, attempt, previousDelayMs);
      policy.onRetry?.({ attempt, error: caught, status, delayMs });

      await sleep(delayMs, signal);
      if (signal !== undefined && isAborted(signal)) throw abortErrorFor(signal);

      previousDelayMs = delayMs;
      failures = attempt;
    }
  }
}
