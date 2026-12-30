import { DefaultTransientStatuses } from '../resilience';
import type { AppError } from '../results';
import type { ApiError } from './ApiError';
import { ApiFailureCode, type ApiFailure } from './ApiFailure';
import { ProblemDetailsExtensions, type ProblemTextOptions } from './ProblemDetailsExtensions';
import { readRetryAfterMs } from './RetryAfter';

/** Defines how a failure's reason is read. */
export interface FailureReasonOptions extends ProblemTextOptions {
  /** The text without readable problem text; by default the failure's own message. */
  readonly fallback?: string;
}

/** Extends `ApiFailure` with the sentence a person reads and the reads a retry needs. */
export const ApiFailureExtensions = {
  /**
   * Describes why a request failed: the API's problem text, else `fallback`, else the failure's message.
   *
   * @param failure An `ApiFailure`, an `ApiError` or any `AppError`; nothing yields `fallback` or `''`.
   * @remarks For an API that writes its problem text for people, as the be SDK's `AppError` messages are.
   */
  reason(failure: AppError | ApiError | null | undefined, options: FailureReasonOptions = {}): string {
    if (!failure) return options.fallback ?? '';
    return (
      ProblemDetailsExtensions.text(ProblemDetailsExtensions.of(failure), options) ??
      options.fallback ??
      failure.message
    );
  },

  /** Returns the wait `Retry-After` asks for (ms); `undefined` when absent or unreadable. */
  retryAfterMs(failure: ApiFailure | null | undefined): number | undefined {
    return failure ? readRetryAfterMs(failure.headers) : undefined;
  },

  /**
   * Checks whether trying again might succeed: a lost connection, a timeout or a transient status.
   *
   * @param statuses The transient statuses; 408, 429 and the 5xx gateway family by default.
   */
  isTransient(failure: ApiFailure, statuses: ReadonlyArray<number> = DefaultTransientStatuses): boolean {
    if (failure.code === ApiFailureCode.Transport || failure.code === ApiFailureCode.Timeout) return true;
    return failure.code === ApiFailureCode.Http && statuses.includes(failure.status);
  },
} as const;
