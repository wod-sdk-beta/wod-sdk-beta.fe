import { CancelledError, MutationCache, QueryCache, QueryClient } from '@tanstack/vue-query';

import { isAbortError } from '../../../foundation/errors';
import { ApiError, ApiFailureCode, type ApiFailure } from '../../../foundation/http';
import type { RequestScope } from '../../../foundation/http/RequestScope';
import { computeRetryDelay, DefaultRetryPolicy, shouldRetry, type RetryPolicy } from '../../../foundation/resilience';

import { queryScope } from './QueryLifetime';
import { toApiFailure } from './QueryOutcome';

const StaleTimeMs = 30_000;
const GcTimeMs = 5 * 60_000;

/** The failures a retry may answer; a body that breaks its contract never does. */
const RetryableCodes: ReadonlyArray<ApiFailureCode> = [ApiFailureCode.Http, ApiFailureCode.Transport];

/** Recognizes vendor cancellation and the transport cancellation failure bridge. */
function isCancellation(error: unknown): boolean {
  return (
    error instanceof CancelledError ||
    isAbortError(error) ||
    (error instanceof ApiError && error.failure.code === ApiFailureCode.Cancelled)
  );
}

/** A query's or mutation's `meta`; `suppressGlobalError: true` keeps its failures from `onError`. */
export type AppQueryMeta = Record<string, unknown>;

/** Carries the failing query's / mutation's context into the global `onError`. */
export interface QueryErrorContext {
  /** The `meta` attached at the call site, or `undefined` when none was set. */
  readonly meta: AppQueryMeta | undefined;
}

/** Defines options for `createQueryClient`. */
export interface CreateQueryClientOptions {
  /** Optional auth/session lifetime. Invalidation clears private queries and invalidates late callbacks. */
  readonly scope?: RequestScope;
  /** Hears every query or mutation failure, except cancellations and suppressed ones. */
  readonly onError?: (error: ApiFailure, context: QueryErrorContext) => void;

  /** The retry policy of transient query failures, `DefaultRetryPolicy` by default; mutations never retry. */
  readonly retry?: RetryPolicy;
}

/** Creates the app `QueryClient`: house defaults, a retry policy and one error seam. */
export interface AppQueryClient extends QueryClient {
  /** Clears this client and cancels its current operation generation. */
  readonly invalidateSession: () => void;
  /** Permanently releases this client and its external session subscription. */
  readonly dispose: () => void;
}
/** Builds the app's query client, with one global error seam and the SDK's retry policy. */
export function createQueryClient(options: CreateQueryClientOptions = {}): AppQueryClient {
  const handleError = (error: unknown, meta: AppQueryMeta | undefined): void => {
    if (isCancellation(error)) return;
    if (meta?.suppressGlobalError === true) return;
    options.onError?.(toApiFailure(error), { meta });
  };
  const policy = options.retry ?? DefaultRetryPolicy;

  const client = new QueryClient({
    queryCache: new QueryCache({ onError: (error, query) => handleError(error, query.meta) }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => handleError(error, mutation.meta),
    }),
    defaultOptions: {
      queries: {
        staleTime: StaleTimeMs,
        gcTime: GcTimeMs,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) =>
          error instanceof ApiError &&
          RetryableCodes.includes(error.failure.code) &&
          shouldRetry(policy, failureCount, error.status),
        retryDelay: (attemptIndex) => computeRetryDelay(policy, attemptIndex + 1),
      },
      mutations: { retry: 0 },
    },
  });
  const scope = queryScope(client);
  const unsubscribe = options.scope?.subscribe(() => {
    if (options.scope?.capture().isCurrent()) scope.invalidate();
    else scope.dispose();
  });
  return Object.assign(client, {
    invalidateSession: scope.invalidate,
    dispose: () => {
      unsubscribe?.();
      scope.dispose();
    },
  });
}
