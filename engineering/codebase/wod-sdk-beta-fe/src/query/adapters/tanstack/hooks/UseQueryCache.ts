import { scopedQueryFn } from '../QueryLifetime';
import { useQueryClient, type QueryKey } from '@tanstack/vue-query';

import type { Endpoint } from '../Endpoints';

/** Defines the imperative cache accessor returned by `useQueryCache`. */
export interface QueryCacheApi {
  /** Reads the cached value at `key`, or `undefined` when absent. */
  readonly get: <TData>(key: QueryKey) => TData | undefined;

  /** Writes `key` — a value, or an updater `(previous) => next` (the TanStack setter form). */
  readonly set: <TData>(key: QueryKey, data: TData | ((previous: TData | undefined) => TData)) => void;

  /** Marks the queries under `key` stale and refetches the active ones. */
  readonly invalidate: (key: QueryKey) => Promise<void>;

  /** Removes the queries under `key` from the cache. */
  readonly remove: (key: QueryKey) => void;

  /** Warms the endpoint's key in the background — deduped against a live query. */
  readonly prefetch: (endpoint: Endpoint<unknown>) => Promise<void>;
}

/**
 * Provides access to the query cache — imperative get/set/invalidate/remove/prefetch by key,
 * wrapping the active `QueryClient`.
 *
 * Returns a plain object. There is nothing reactive here: every member is a command, and the client
 * is stable for the component's lifetime.
 */
export function useQueryCache(): QueryCacheApi {
  const client = useQueryClient();

  return {
    get: <TData>(key: QueryKey): TData | undefined => client.getQueryData<TData>(key),
    set: <TData>(key: QueryKey, data: TData | ((previous: TData | undefined) => TData)): void => {
      client.setQueryData<TData>(key, data);
    },
    invalidate: (key: QueryKey): Promise<void> => client.invalidateQueries({ queryKey: key }),
    remove: (key: QueryKey): void => {
      client.removeQueries({ queryKey: key });
    },
    prefetch: ({ key, queryFn }: Endpoint<unknown>): Promise<void> =>
      client.prefetchQuery({ queryKey: key, queryFn: scopedQueryFn(client, queryFn) }),
  };
}
