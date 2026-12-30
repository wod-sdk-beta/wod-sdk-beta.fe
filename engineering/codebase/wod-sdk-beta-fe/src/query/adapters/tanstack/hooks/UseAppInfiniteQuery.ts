import { computed, toValue, type ComputedRef, type Ref } from 'vue';
import { useInfiniteQuery, useQueryClient, type InfiniteData, type QueryKey } from '@tanstack/vue-query';

import type { AppQueryMeta } from '../CreateQueryClient';
import type { InfiniteEndpoint, InfiniteEndpointSource } from '../Endpoints';
import { idleQueryOptions, scopedQueryFn, useQueryRevision } from '../QueryLifetime';
import { appReadState, type AppReadState } from '../ReadState';

/** Defines options for `useAppInfiniteQuery`. */
export interface UseAppInfiniteQueryOptions<TItem, TPage, TParam = unknown> {
  /** The infinite endpoint to read, or one built from current values; `null` reads nothing. */
  readonly endpoint: InfiniteEndpointSource<TPage, TParam>;

  /** Extracts items from a page — the page itself is the item array when omitted. */
  readonly mapPage?: (page: TPage) => ReadonlyArray<TItem>;

  /** Poll interval in ms, or a fn of the current items → ms / `false` (poll-while-running). */
  readonly refetchIntervalMs?: number | ((items: ReadonlyArray<TItem>) => number | false);

  /** Metadata for the global `onError`; `suppressGlobalError: true` keeps failures out. */
  readonly meta?: AppQueryMeta;
}

/**
 * Represents an infinite query's slice — every member reactive.
 * @remarks Loading the next page is `isFetching` and `isFetchingNextPage`, never `isRefreshing`.
 */
export interface UseAppInfiniteQueryReturn<TItem> extends AppReadState {
  /** Every fetched page flattened to items. */
  readonly items: ComputedRef<ReadonlyArray<TItem>>;

  /** Whether another page can be fetched. */
  readonly hasNextPage: Ref<boolean>;

  /** Fetches the next page. */
  readonly fetchNextPage: () => unknown;

  /** True while the next page is in flight. */
  readonly isFetchingNextPage: Ref<boolean>;
}

/** Manages a paginated resource — wraps `useInfiniteQuery`, flattens pages to items, supports poll-while-running. */
export function useAppInfiniteQuery<TItem, TPage, TParam = unknown>({
  endpoint,
  mapPage,
  refetchIntervalMs,
  meta,
}: UseAppInfiniteQueryOptions<TItem, TPage, TParam>): UseAppInfiniteQueryReturn<TItem> {
  // A plain closure is enough — Vue recomputes only when a tracked dependency changes.
  const extract = (page: TPage): ReadonlyArray<TItem> =>
    mapPage ? mapPage(page) : (page as unknown as ReadonlyArray<TItem>);

  const client = useQueryClient();
  const revision = useQueryRevision(client);
  // The page param is untyped here, since vue-query's wrapper type rejects a generic one.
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
        refetchIntervalMs === undefined
          ? undefined
          : (query_) => {
              if (typeof refetchIntervalMs === 'number') return refetchIntervalMs;
              const current = (query_.state.data?.pages ?? []).flatMap((page) => [...extract(page)]);
              return refetchIntervalMs(current);
            },
    };
  });

  return {
    ...appReadState(query),
    items: computed(() => (query.data.value?.pages ?? []).flatMap((page) => [...extract(page)])),
    hasNextPage: query.hasNextPage,
    fetchNextPage: query.fetchNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
  };
}
