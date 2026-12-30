import { hashKey, useMutation, useQueryClient, type QueryClient, type QueryKey } from '@tanstack/vue-query';

import type { ApiFailure } from '../../../../foundation/http';
import type { Result } from '../../../../foundation/results';

import type { AppQueryMeta } from '../CreateQueryClient';
import type { Endpoint } from '../Endpoints';
import { runOptimisticTransaction } from '../OptimisticTransactions';
import { assertQueryCurrent, withinQueryScope } from '../QueryLifetime';
import { resolveQueryResult } from '../QueryOutcome';
import { sessionMutationReturn, type SessionMutationInput } from '../SessionMutation';
import type { UseAppMutationReturn } from './UseAppMutation';

/** Defines one cached query an optimistic mutation patches — where it lives and how it changes. */
export interface OptimisticTarget<TVars, TCached = unknown> {
  /** Locates the cached entry to patch — a query key, or an endpoint def (patched at its `key`). */
  readonly key: QueryKey | Endpoint<TCached>;

  /** Produces the next cached value; `current` is `undefined` for an empty key, and rollback removes a seed. */
  // Method syntax, so targets with different `TCached` shapes share one array.
  apply(current: TCached | undefined, vars: TVars): TCached;
}

/** Defines options for `useOptimisticMutation`. */
export interface UseOptimisticMutationOptions<TData, TVars> {
  /** Performs the mutation against the backend. */
  readonly mutationFn: (vars: TVars, context: { readonly signal: AbortSignal }) => Promise<Result<TData, ApiFailure>>;

  /** The cached queries to patch: cancelled, snapshotted and applied, then rolled back on error. */
  readonly targets: ReadonlyArray<OptimisticTarget<TVars>>;

  /** Whether to invalidate every target key once settled, true by default. */
  readonly invalidateOnSettle?: boolean;

  /** Metadata for the global `onError` seam — `suppressGlobalError: true` keeps this mutation's failures out. */
  readonly meta?: AppQueryMeta;
}

/** A patched entry — the unit of rollback. */
interface TargetSnapshot {
  readonly queryKey: QueryKey;

  /** The data before the first patch, `undefined` for a seeded entry. */
  readonly previous: unknown;

  /** The data after the last patch: an entry that no longer holds it was written by someone else. */
  readonly written: unknown;
}

/** Resolves a target locator to its query key — unwraps an endpoint def, passes a bare key through. */
function resolveKey(key: QueryKey | Endpoint<unknown>): QueryKey {
  return 'queryFn' in key ? key.key : key;
}

/** Puts one entry back, unless a newer write replaced the patch. */
function rollBack(client: QueryClient, { queryKey, previous, written }: TargetSnapshot): void {
  const query = client.getQueryCache().find({ queryKey, exact: true });
  if (!query || query.state.data !== written) return;
  if (previous !== undefined) client.setQueryData(queryKey, () => previous);
  // Removing an entry a mounted read shows would leave the seed on its screen: empty it and read it again.
  else if (query.getObserversCount() > 0) void client.resetQueries({ queryKey, exact: true });
  else client.removeQueries({ queryKey, exact: true });
}

/**
 * Patches targets before the request, rolls back on error and reconciles on settle.
 * @remarks Transactions on one client serialize, so a rollback never erases a later write.
 */
export function useOptimisticMutation<TData, TVars>({
  mutationFn,
  targets,
  invalidateOnSettle = true,
  meta,
}: UseOptimisticMutationOptions<TData, TVars>): UseAppMutationReturn<TData, TVars> {
  const queryClient = useQueryClient();

  const mutation = useMutation<TData, Error, SessionMutationInput<TVars>>({
    meta,
    mutationFn: ({ vars, origin }) =>
      withinQueryScope(origin, () =>
        runOptimisticTransaction(queryClient, async () => {
          assertQueryCurrent(origin);
          const keys = targets.map((target) => resolveKey(target.key));
          await Promise.all(keys.map((queryKey) => queryClient.cancelQueries({ queryKey, exact: true })));
          assertQueryCurrent(origin);
          // By entry, not by target: two targets may name one entry, and it rolls back to where it started.
          const snapshots = new Map<string, TargetSnapshot>();
          try {
            for (const target of targets) {
              const queryKey = resolveKey(target.key);
              const hash = hashKey(queryKey);
              const current = queryClient.getQueryData(queryKey);
              const previous = snapshots.has(hash) ? snapshots.get(hash)!.previous : current;
              queryClient.setQueryData(queryKey, () => target.apply(current, vars));
              snapshots.set(hash, { queryKey, previous, written: queryClient.getQueryData(queryKey) });
            }
            return await withinQueryScope(origin, () =>
              resolveQueryResult(mutationFn(vars, { signal: origin.signal })),
            );
          } catch (error) {
            if (origin.isCurrent()) for (const snapshot of snapshots.values()) rollBack(queryClient, snapshot);
            throw error;
          } finally {
            // The transaction stays locked through reconciliation; the next snapshot sees settled data.
            if (origin.isCurrent() && invalidateOnSettle)
              await Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey, exact: true })));
          }
        }),
      ),
  });

  return sessionMutationReturn(queryClient, mutation);
}
