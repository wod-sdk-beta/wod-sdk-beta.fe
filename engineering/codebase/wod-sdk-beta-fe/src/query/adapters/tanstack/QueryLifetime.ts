import { computed, onScopeDispose, shallowRef, type ComputedRef, type Ref } from 'vue';
import { skipToken, type Query, type QueryClient } from '@tanstack/vue-query';
import { ApiError, ApiFailureCode, ApiFailureFactory, type ApiFailure } from '../../../foundation/http';
import { combineSignals } from '../../../foundation/async/CombineSignals';
import {
  awaitRequest,
  createRequestScope,
  type RequestScope,
  type RequestSnapshot,
} from '../../../foundation/http/RequestScope';
import type { Result } from '../../../foundation/results';
import { resolveQueryResult } from './QueryOutcome';

const scopes = new WeakMap<QueryClient, RequestScope>();

/** The one key a read with no endpoint sits on: it holds no data and never fetches (`skipToken`). */
const IdleQueryKey = ['@wod-sdk-beta/fe/query', 'idle'] as const;

/** The options of a read with no endpoint — `as const` keeps `skipToken` a `unique symbol`, which TanStack matches. */
export function idleQueryOptions() {
  return { queryKey: IdleQueryKey, queryFn: skipToken } as const;
}

/** The query client's private lifetime; independent clients and SSR requests never share state. */
export function queryScope(client: QueryClient): RequestScope {
  let scope = scopes.get(client);
  if (!scope) {
    scope = createRequestScope();
    scopes.set(client, scope);
    scope.subscribe(() => client.clear());
  }
  return scope;
}

/** Guards callbacks and transports at a captured session boundary. */
export function assertQueryCurrent(origin: RequestSnapshot): void {
  if (!origin.isCurrent()) throw new ApiError(ApiFailureFactory.create(ApiFailureCode.Cancelled));
}

/** Stops waiting for an obsolete operation and observes its eventual settlement. */
export async function withinQueryScope<T>(origin: RequestSnapshot, run: () => Promise<T>): Promise<T> {
  assertQueryCurrent(origin);
  try {
    const value = await awaitRequest(run, origin.signal);
    assertQueryCurrent(origin);
    return value;
  } catch (error) {
    assertQueryCurrent(origin);
    throw error;
  }
}

/** Wraps a Result fetcher as a `queryFn` bound to the session, so a late answer is never cached. */
export function scopedQueryFn<TContext extends { readonly signal: AbortSignal }, TRaw>(
  client: QueryClient,
  fetch: (context: TContext) => Promise<Result<TRaw, ApiFailure>>,
): (context: TContext) => Promise<TRaw> {
  return async (context) => {
    const origin = queryScope(client).capture();
    const combined = combineSignals(context.signal, origin.signal);
    try {
      return await withinQueryScope(origin, () => resolveQueryResult(fetch({ ...context, signal: combined.signal })));
    } finally {
      combined.dispose();
    }
  };
}

/** Rebinds live observers to the cleared cache after a session boundary. */
export function useQueryRevision(client: QueryClient): Ref<number> {
  const scope = queryScope(client);
  const revision = shallowRef(scope.capture().revision);
  const unsubscribe = scope.subscribe(() => {
    revision.value = scope.capture().revision;
  });
  onScopeDispose(unsubscribe);
  return revision;
}

/** Picks the data to show while a new key loads: the previous key's, or nothing. */
export type HoldPrevious = <TRaw>(
  previous: TRaw | undefined,
  query: Query<TRaw, Error> | undefined,
) => TRaw | undefined;

/** Holds the previous key's data while a new key loads, never across a session change. */
export function useHoldPrevious(client: QueryClient, revision: Ref<number>): ComputedRef<HoldPrevious> {
  // TanStack keeps a held placeholder while the function's identity holds, so each session gets its own function.
  return computed(() => {
    void revision.value;
    return (previous, query) =>
      query && client.getQueryCache().get(query.queryHash) === (query as unknown) ? previous : undefined;
  });
}
