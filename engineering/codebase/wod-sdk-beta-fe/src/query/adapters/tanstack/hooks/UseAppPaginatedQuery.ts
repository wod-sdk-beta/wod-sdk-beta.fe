import { computed, toValue, type ComputedRef, type Ref } from 'vue';
import { useQuery, useQueryClient, type QueryKey } from '@tanstack/vue-query';

import type { AppQueryMeta } from '../CreateQueryClient';
import type { EndpointSource } from '../Endpoints';
import { idleQueryOptions, scopedQueryFn, useHoldPrevious, useQueryRevision } from '../QueryLifetime';
import { appReadState, type AppReadState } from '../ReadState';

/** Defines options for `useAppPaginatedQuery`. */
export interface UseAppPaginatedQueryOptions<TItem, TPage> {
  /** The active page's endpoint, with the page number in its key; `null` reads nothing. */
  readonly endpoint: EndpointSource<TPage>;

  /** Extracts items from a page — the page itself is the item array when omitted. */
  readonly mapPage?: (page: TPage) => ReadonlyArray<TItem>;

  /** Metadata for the global `onError` seam — `suppressGlobalError: true` keeps this query's failures out. */
  readonly meta?: AppQueryMeta;
}

/** Represents a page/offset paginated query's slice — every member reactive. */
export interface UseAppPaginatedQueryReturn<TItem, TPage> extends AppReadState {
  /** The current page's items. */
  readonly items: ComputedRef<ReadonlyArray<TItem>>;

  /** The page as fetched, with its counts; the held previous one while `isPreviousData`. */
  readonly page: Ref<TPage | undefined>;

  /** True while the held previous page is being shown during a page change. */
  readonly isPreviousData: Ref<boolean>;
}

/** Page or offset pagination that keeps the previous page while the next loads. */
export function useAppPaginatedQuery<TItem, TPage>({
  endpoint,
  mapPage,
  meta,
}: UseAppPaginatedQueryOptions<TItem, TPage>): UseAppPaginatedQueryReturn<TItem, TPage> {
  const client = useQueryClient();
  const revision = useQueryRevision(client);
  const holdPrevious = useHoldPrevious(client, revision);
  const query = useQuery<TPage, Error, TPage, QueryKey>(() => {
    void revision.value;
    const read = toValue(endpoint);
    if (!read) return idleQueryOptions();
    return {
      queryKey: read.key,
      queryFn: scopedQueryFn(client, read.queryFn),
      placeholderData: holdPrevious.value,
      meta,
    };
  });

  const items = computed<ReadonlyArray<TItem>>(() => {
    const data = query.data.value;
    if (data === undefined) return [];
    return mapPage ? mapPage(data) : (data as unknown as ReadonlyArray<TItem>);
  });

  return { ...appReadState(query), items, page: query.data, isPreviousData: query.isPlaceholderData };
}
