import { BackoffStrategy } from './enums/BackoffStrategy';
import { JitterStrategy } from './enums/JitterStrategy';

/** The transient statuses by default, `0` standing for no answer. */
export const DefaultTransientStatuses: ReadonlyArray<number> = Object.freeze([0, 408, 429, 500, 502, 503, 504]);

/** Defines what `onRetry` is told. */
export interface RetryContext {
  /** The number of the coming retry, from 1. */
  readonly attempt: number;

  /** The error that triggered the retry. */
  readonly error: unknown;

  /** The HTTP status, `0` without an answer. */
  readonly status: number;

  /** The wait before this retry (ms). */
  readonly delayMs: number;
}

/** Defines how often, how long apart and for which statuses to retry. */
export interface RetryPolicy {
  /** The most retries after the first failure. */
  readonly maxRetries: number;

  /** How the delay grows. */
  readonly backoff: BackoffStrategy;

  /** The first delay (ms). */
  readonly baseDelayMs: number;

  /** The longest delay (ms), none when absent. */
  readonly maxDelayMs?: number;

  /** The jitter of each delay, `None` by default. */
  readonly jitter?: JitterStrategy;

  /** The statuses to retry, `DefaultTransientStatuses` by default. */
  readonly retryableStatuses?: ReadonlyArray<number>;

  /** Called before each retry. */
  readonly onRetry?: (context: RetryContext) => void;
}

/** The default policy: two exponential retries from 1 s up to 30 s, with full jitter. */
export const DefaultRetryPolicy: RetryPolicy = Object.freeze({
  maxRetries: 2,
  backoff: BackoffStrategy.Exponential,
  baseDelayMs: 1_000,
  maxDelayMs: 30_000,
  jitter: JitterStrategy.Full,
  retryableStatuses: DefaultTransientStatuses,
});
