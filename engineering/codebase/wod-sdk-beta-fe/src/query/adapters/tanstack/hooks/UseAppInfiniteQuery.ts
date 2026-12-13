import { idleQueryOptions, scopedQueryFn, useQueryRevision } from '../QueryLifetime';
import { computed, toValue, type ComputedRef, type Ref } from 'vue';
import { useInfiniteQuery, useQueryClient, type InfiniteData, type QueryKey } from '@tanstack/vue-query';

import type { ApiFailure } from '../../../../foundation/http';

import type { AppQueryMeta } from '../CreateQueryClient';
import type { InfiniteEndpoint, InfiniteEndpointSource } from '../Endpoints';
import { toApiFailure } from '../QueryOutcome';

/** Defines options for `useAppInfiniteQuery`. */
export interface UseAppInfiniteQueryOptions<TItem, TPage, TParam = unknown> {
  /**
   * The read — an infinite endpoint (`defineInfiniteEndpoint({ key, initialPageParam, queryFn, getNextPageParam })`),
   * or a ref or getter that builds one; a getter re-reads on every dependency change, and `null` or `undefined` reads
   * nothing: `items` stays empty and `loading` false. The endpoint carries the server's paging rule. Build it with a
   * factory over plain values and call that in the getter, `endpoint: () => feedEndpoint(filter.value)`.
   */
  readonly endpoint: InfiniteEndpointSource<TPage, TParam>;

  /** Extracts items from a page — the page itself is the item array when omitted. */
  readonly mapPage?: (page: TPage) => ReadonlyArray<TItem>;

  /** Poll interval in ms, or a fn of the current items → ms / `false` (poll-while-running). */
  readonly refetchInterval?: number | ((items: ReadonlyArray<TItem>) => number | false);

  /**
   * Metadata for the global `onError` seam — `suppressGlobalError: true` keeps this query's failures
   * out (e.g. polls that would otherwise toast per failed refetch).
   */
  readonly meta?: AppQueryMeta;
}

/** Represents an infinite query's slice — every member reactive. */
export interface UseAppInfiniteQueryReturn<TItem> {
  /** Every fetched page flattened to items. */
  readonly items: ComputedRef<ReadonlyArray<TItem>>;

  /** True while there is no page yet and a fetch is in flight. */
  readonly loading: ComputedRef<boolean>;

  /** The failure coerced to `ApiFailure`, or `null`. */
  readonly error: ComputedRef<ApiFailure | null>;

  /** Whether another page can be fetched. */
  readonly hasNextPage: Ref<boolean>;

  /** Fetches the next page. */
  readonly fetchNextPage: (...args: never[]) => unknown;

  /** True while the next page is in flight. */
  readonly isFetchingNextPage: Ref<boolean>;

  /** Refetches every fetched page. */
  readonly refetch: () => unknown;
}

/** Manages a paginated resource — wraps `useInfiniteQuery`, flattens pages to items, supports poll-while-running. */
export function useAppInfiniteQuery<TItem, TPage, TParam = unknown>({
  endpoint,
  mapPage,
  refetchInterval,
  meta,
}: UseAppInfiniteQueryOptions<TItem, TPage, TParam>): UseAppInfiniteQueryReturn<TItem> {
  // A plain closure is enough — Vue recomputes only when a tracked dependency changes.
  const extract = (page: TPage): ReadonlyArray<TItem> =>
    mapPage ? mapPage(page) : (page as unknown as ReadonlyArray<TItem>);

  const client = useQueryClient();
  const revision = useQueryRevision(client);
  // The page param is opaque here: vue-query wraps it in `MaybeRefDeep`, which a generic `TParam` does not satisfy, and
  // nothing in this hook reads it. The endpoint keeps its own `TParam` typing for the fetcher and the paging rule.
  const query = useInfiniteQuery<TPage, Error, InfiniteData<TPage, unknown>, QueryKey, unknown>(() => {
    void revision.value; // a session change rebinds the observer to the cleared cache
    const read = toValue(endpoint) as InfiniteEndpoint<TPage, unknown> | null | undefined;
    if (!read) {
      // Nothing to read: the idle key holds no pages, and no page param is ever asked for.
      return { ...idleQueryOptions(), initialPageParam: undefined, getNextPageParam: () => undefined };
    }
    return {
      queryKey: read.key,
      queryFn: scopedQueryFn(client, read.queryFn),
      initialPageParam: read.initialPageParam,
      // TanStack ends a list on `undefined`; the endpoint may say `null` too.
      getNextPageParam: (lastPage, allPages) => read.getNextPageParam(lastPage, allPages) ?? undefined,
      meta,
      refetchInterval:
        refetchInterval === undefined
          ? undefined
          : (query_) => {
              if (typeof refetchInterval === 'number') return refetchInterval;
              const current = (query_.state.data?.pages ?? []).flatMap((page) => [...extract(page)]);
              return refetchInterval(current);
            },
    };
  });

  return {
    items: computed(() => (query.data.value?.pages ?? []).flatMap((page) => [...extract(page)])),
    loading: computed(() => query.isPending.value && query.isFetching.value),
    error: computed(() => (query.error.value ? toApiFailure(query.error.value) : null)),
    hasNextPage: query.hasNextPage,
    fetchNextPage: query.fetchNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
    refetch: query.refetch,
  };
}
