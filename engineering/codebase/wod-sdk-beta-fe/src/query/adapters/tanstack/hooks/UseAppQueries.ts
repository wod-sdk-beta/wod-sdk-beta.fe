import { computed, toValue, type ComputedRef, type MaybeRefOrGetter, type Ref } from 'vue';
import { useQueries, useQueryClient, type QueryObserverResult } from '@tanstack/vue-query';

import type { ApiFailure } from '../../../../foundation/http';

import type { AppQueryMeta } from '../CreateQueryClient';
import type { Endpoint } from '../Endpoints';
import { scopedQueryFn, useQueryRevision } from '../QueryLifetime';
import { toApiFailure } from '../QueryOutcome';

/** Represents one entry's slice of a `useAppQueries` batch. */
export interface AppQueryState<TData> {
  /** The mapped domain payload, or `undefined` until this entry resolves. */
  readonly data: TData | undefined;

  /** True while any request of this entry is in flight. */
  readonly isFetching: boolean;

  /** True while this entry has no data yet and a fetch is in flight. */
  readonly isFirstLoad: boolean;

  /** True while this entry's data is showing and it is being read again. */
  readonly isRefreshing: boolean;

  /** This entry's failure coerced to `ApiFailure`, or `null`. */
  readonly error: ApiFailure | null;
}

/** Defines options for `useAppQueries` — `TRaw` first so it infers from the endpoints, `TData` defaults to it. */
export interface UseAppQueriesOptions<TRaw, TData = TRaw> {
  /** The endpoints read in parallel; an empty list reads nothing and a getter rebuilds the batch. */
  readonly endpoints: MaybeRefOrGetter<ReadonlyArray<Endpoint<TRaw>>>;

  /** Maps each entry's raw payload to the domain shape — identity when omitted. */
  readonly map?: (raw: TRaw) => TData;

  /** Metadata for the global `onError` seam on every entry — `suppressGlobalError: true` keeps their failures out. */
  readonly meta?: AppQueryMeta;
}

/** Represents a parallel batch's aggregated slice — every member reactive. */
export interface UseAppQueriesReturn<TData> {
  /** One slice per entry, in the order they were given. */
  readonly results: ComputedRef<ReadonlyArray<AppQueryState<TData>>>;

  /** Just the payloads, positionally aligned with the entries. */
  readonly data: ComputedRef<ReadonlyArray<TData | undefined>>;

  /** True while any entry is on its first load. */
  readonly isFirstLoad: ComputedRef<boolean>;

  /** Every entry's failure, coerced. */
  readonly errors: ComputedRef<ReadonlyArray<ApiFailure>>;
}

/** Runs a batch of queries, mapping each and aggregating first loads and errors. */
export function useAppQueries<TRaw, TData = TRaw>({
  endpoints,
  map,
  meta,
}: UseAppQueriesOptions<TRaw, TData>): UseAppQueriesReturn<TData> {
  // Asserted, since `useQueries` types results only for a fixed tuple.
  const client = useQueryClient();
  const revision = useQueryRevision(client);
  const results = useQueries({
    queries: computed(() => {
      void revision.value; // a session change rebinds every observer to the cleared cache
      return toValue(endpoints).map((endpoint) => ({
        queryKey: endpoint.key,
        queryFn: scopedQueryFn(client, endpoint.queryFn),
        select: map ?? ((raw: TRaw) => raw as unknown as TData),
        meta,
      }));
    }),
  }) as unknown as Ref<ReadonlyArray<QueryObserverResult<TData, Error>>>;

  const mapped = computed<ReadonlyArray<AppQueryState<TData>>>(() =>
    results.value.map((query) => ({
      data: query.data,
      isFetching: query.isFetching,
      isFirstLoad: query.isLoading,
      isRefreshing: query.isRefetching,
      error: query.error ? toApiFailure(query.error) : null,
    })),
  );

  return {
    results: mapped,
    data: computed(() => mapped.value.map((result) => result.data)),
    isFirstLoad: computed(() => mapped.value.some((result) => result.isFirstLoad)),
    errors: computed(() => mapped.value.flatMap((result) => (result.error ? [result.error] : []))),
  };
}
