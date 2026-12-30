import { toValue, type MaybeRefOrGetter, type Ref } from 'vue';
import { useQuery, useQueryClient, type QueryKey } from '@tanstack/vue-query';

import type { AppQueryMeta } from '../CreateQueryClient';
import type { EndpointSource } from '../Endpoints';
import { idleQueryOptions, scopedQueryFn, useHoldPrevious, useQueryRevision } from '../QueryLifetime';
import { appReadState, type AppReadState } from '../ReadState';

/** Defines options for `useAppQuery`; `TData` defaults to the inferred `TRaw`. */
export interface UseAppQueryOptions<TRaw, TData = TRaw> {
  /** The endpoint to read, or one built from current values; `null` reads nothing. */
  readonly endpoint: EndpointSource<TRaw>;

  /** Maps the raw payload to the domain shape — identity when omitted. */
  readonly map?: (raw: TRaw) => TData;

  /** Polls every this many milliseconds, not in a background tab; `false` or `undefined` stops. */
  readonly refetchIntervalMs?: MaybeRefOrGetter<number | false | undefined>;

  /** Metadata for the global `onError` seam — `suppressGlobalError: true` keeps this query's failures out. */
  readonly meta?: AppQueryMeta;

  /** Keeps the previous key's data while a new key loads, false by default. */
  readonly keepPreviousData?: boolean;
}

/** Represents a single-resource query's slice — every member reactive. */
export interface UseAppQueryReturn<TData> extends AppReadState {
  /** The mapped domain payload, or `undefined` until it resolves. */
  readonly data: Ref<TData | undefined>;

  /** True while `data` is the previous key's, held by `keepPreviousData` until the new key resolves. */
  readonly isPreviousData: Ref<boolean>;
}

/** Reads one resource, mapping it and coercing failures to `ApiFailure`; the fields are refs. */
export function useAppQuery<TRaw, TData = TRaw>({
  endpoint,
  map,
  refetchIntervalMs,
  meta,
  keepPreviousData = false,
}: UseAppQueryOptions<TRaw, TData>): UseAppQueryReturn<TData> {
  // One getter for all options, so a change evaluates the endpoint once, key and fetcher together.
  const client = useQueryClient();
  const revision = useQueryRevision(client);
  const holdPrevious = useHoldPrevious(client, revision);
  const query = useQuery<TRaw, Error, TData, QueryKey>(() => {
    void revision.value; // a session change rebinds the observer to the cleared cache
    const read = toValue(endpoint);
    if (!read) return idleQueryOptions();
    return {
      queryKey: read.key,
      queryFn: scopedQueryFn(client, read.queryFn),
      select: map ?? ((raw: TRaw) => raw as unknown as TData),
      refetchInterval: toValue(refetchIntervalMs) ?? false,
      meta,
      ...(keepPreviousData ? { placeholderData: holdPrevious.value } : {}),
    };
  });

  return { ...appReadState(query), data: query.data, isPreviousData: query.isPlaceholderData };
}
