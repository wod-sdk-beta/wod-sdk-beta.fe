import { scopedQueryFn, useQueryRevision } from '../QueryLifetime';
import { computed, toValue, type ComputedRef, type MaybeRefOrGetter, type Ref } from 'vue';
import { useQueries, useQueryClient, type QueryObserverResult } from '@tanstack/vue-query';

import type { ApiFailure } from '../../../../foundation/http';

import type { AppQueryMeta } from '../CreateQueryClient';
import type { Endpoint } from '../Endpoints';
import { toApiFailure } from '../QueryOutcome';

/** Represents one entry's slice of a `useAppQueries` batch. */
export interface AppQueryState<TData> {
  /** The mapped domain payload, or `undefined` until this entry resolves. */
  readonly data: TData | undefined;

  /** True while this entry has no data yet and a fetch is in flight. */
  readonly loading: boolean;

  /** This entry's failure coerced to `ApiFailure`, or `null`. */
  readonly error: ApiFailure | null;
}

/** Defines options for `useAppQueries` — `TRaw` first so it infers from the endpoints, `TData` defaults to it. */
export interface UseAppQueriesOptions<TRaw, TData = TRaw> {
  /**
   * One read per entry, run in parallel — the count may vary; an empty list reads nothing. A ref or getter re-builds
   * the batch reactively: `endpoints: () => ids.value.map(itemEndpoint)`.
   */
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

  /** True while any entry is still loading. */
  readonly loading: ComputedRef<boolean>;

  /** Every entry's failure, coerced. */
  readonly errors: ComputedRef<ReadonlyArray<ApiFailure>>;
}

/**
 * Manages a dynamic batch of parallel queries — wraps `useQueries`, maps each raw→domain, and
 * aggregates loading/errors.
 */
export function useAppQueries<TRaw, TData = TRaw>({
  endpoints,
  map,
  meta,
}: UseAppQueriesOptions<TRaw, TData>): UseAppQueriesReturn<TData> {
  // `useQueries` types its result off a tuple of per-entry option types; a homogeneous, run-time
  // sized array cannot be expressed that way, so the result is asserted — the same widening the
  // React original applied to `UseQueryResult<TData, Error>[]`.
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
      loading: query.isPending && query.isFetching,
      error: query.error ? toApiFailure(query.error) : null,
    })),
  );

  return {
    results: mapped,
    data: computed(() => mapped.value.map((result) => result.data)),
    loading: computed(() => mapped.value.some((result) => result.loading)),
    errors: computed(() => mapped.value.flatMap((result) => (result.error ? [result.error] : []))),
  };
}
