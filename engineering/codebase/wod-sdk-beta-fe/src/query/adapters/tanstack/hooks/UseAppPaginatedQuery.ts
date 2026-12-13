import { idleQueryOptions, scopedQueryFn, useQueryRevision } from '../QueryLifetime';
import { computed, toValue, type ComputedRef, type Ref } from 'vue';
import { useQuery, useQueryClient, type QueryKey } from '@tanstack/vue-query';

import type { ApiFailure } from '../../../../foundation/http';

import type { AppQueryMeta } from '../CreateQueryClient';
import type { EndpointSource } from '../Endpoints';
import { toApiFailure } from '../QueryOutcome';

/** Defines options for `useAppPaginatedQuery`. */
export interface UseAppPaginatedQueryOptions<TItem, TPage> {
  /**
   * The active page's read — an `Endpoint`, or a ref or getter that builds one; `null` or `undefined` reads nothing.
   * The page number is one of the endpoint factory's arguments, and part of its key: `endpoint: () =>
   * pageEndpoint(filter.value, page.value)`. Changing the page moves the read to that page's endpoint.
   */
  readonly endpoint: EndpointSource<TPage>;

  /** Extracts items from a page — the page itself is the item array when omitted. */
  readonly mapPage?: (page: TPage) => ReadonlyArray<TItem>;

  /** Metadata for the global `onError` seam — `suppressGlobalError: true` keeps this query's failures out. */
  readonly meta?: AppQueryMeta;
}

/** Represents a page/offset paginated query's slice — every member reactive. */
export interface UseAppPaginatedQueryReturn<TItem, TPage> {
  /** The current page's items. */
  readonly items: ComputedRef<ReadonlyArray<TItem>>;

  /**
   * The raw page as fetched (`TPage`) — total count / page count / `hasMore` live here; `undefined`
   * until the first page resolves. While `isPlaceholder`, it is the held previous page.
   */
  readonly page: Ref<TPage | undefined>;

  /** True while there is no page yet and a fetch is in flight. */
  readonly loading: ComputedRef<boolean>;

  /** The failure coerced to `ApiFailure`, or `null`. */
  readonly error: ComputedRef<ApiFailure | null>;

  /** True while the held previous page is being shown during a page change. */
  readonly isPlaceholder: Ref<boolean>;

  /** Refetches the active page. */
  readonly refetch: () => unknown;
}

/**
 * Manages page/offset pagination — wraps `useQuery` with `keepPreviousData` so the list holds
 * steady between pages.
 */
export function useAppPaginatedQuery<TItem, TPage>({
  endpoint,
  mapPage,
  meta,
}: UseAppPaginatedQueryOptions<TItem, TPage>): UseAppPaginatedQueryReturn<TItem, TPage> {
  const client = useQueryClient();
  const revision = useQueryRevision(client);
  const query = useQuery<TPage, Error, TPage, QueryKey>(() => {
    void revision.value;
    const read = toValue(endpoint);
    if (!read) return idleQueryOptions();
    return {
      queryKey: read.key,
      queryFn: scopedQueryFn(client, read.queryFn),
      placeholderData: (previous, previousQuery) =>
        previousQuery &&
        client.getQueryCache().find({ queryKey: previousQuery.queryKey, exact: true }) === previousQuery
          ? previous
          : undefined,
      meta,
    };
  });

  const items = computed<ReadonlyArray<TItem>>(() => {
    const data = query.data.value;
    if (data === undefined) return [];
    return mapPage ? mapPage(data) : (data as unknown as ReadonlyArray<TItem>);
  });

  return {
    items,
    page: query.data,
    loading: computed(() => query.isPending.value && query.isFetching.value),
    error: computed(() => (query.error.value ? toApiFailure(query.error.value) : null)),
    isPlaceholder: query.isPlaceholderData,
    refetch: query.refetch,
  };
}
