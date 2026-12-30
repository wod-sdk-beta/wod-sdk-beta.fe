import { onScopeDispose, shallowRef, toValue, type MaybeRefOrGetter, type Ref } from 'vue';
import { useQueryClient, type QueryKey } from '@tanstack/vue-query';

import type { ApiFailure } from '../../../../foundation/http';
import { ResultExtensions, type Result } from '../../../../foundation/results';

import type { AppQueryMeta } from '../CreateQueryClient';
import type { Endpoint } from '../Endpoints';
import { queryScope, scopedQueryFn } from '../QueryLifetime';
import { queryOutcome, toApiFailure } from '../QueryOutcome';

/** Defines options for `useAppLazyQuery`; `TData` defaults to the inferred `TRaw`. */
export interface UseAppLazyQueryOptions<TRaw, TData = TRaw> {
  /** The read — an `Endpoint`, or a ref or getter that builds one; read at each `fetch()`, so a getter re-reads. */
  readonly endpoint: MaybeRefOrGetter<Endpoint<TRaw>>;

  /** Maps the raw payload to the domain shape — identity when omitted. */
  readonly map?: (raw: TRaw) => TData;

  /** Metadata for the global `onError` seam — `suppressGlobalError: true` keeps this query's failures out. */
  readonly meta?: AppQueryMeta;
}

/** Represents an imperative query's slice — state as refs, plus the two commands. */
export interface UseAppLazyQueryReturn<TData> {
  /** The mapped payload of the latest successful `fetch()`, or `undefined` before one; a failure keeps it. */
  readonly data: Ref<TData | undefined>;

  /** True while a `fetch()` is in flight. */
  readonly isFetching: Ref<boolean>;

  /** The failure of the last settled `fetch()`, kept while the next goes; a success or `reset` clears it. */
  readonly error: Ref<ApiFailure | null>;

  /** Runs the request on demand; returns the mapped success or expected failure. */
  readonly fetch: () => Promise<Result<TData, ApiFailure>>;

  /** Returns the hook to its idle state and orphans any in-flight call. */
  readonly reset: () => void;
}

/** A query that fetches only on `fetch()`, cached by the endpoint key, where the latest call wins. */
export function useAppLazyQuery<TRaw, TData = TRaw>({
  endpoint,
  map,
  meta,
}: UseAppLazyQueryOptions<TRaw, TData>): UseAppLazyQueryReturn<TData> {
  const client = useQueryClient();

  const data = shallowRef<TData | undefined>(undefined);
  const isFetching = shallowRef(false);
  const error = shallowRef<ApiFailure | null>(null);

  // Only the latest call writes state, so a slow or reset one cannot overwrite it.
  let sequence = 0;

  const fetch = async (): Promise<Result<TData, ApiFailure>> => {
    const read = toValue(endpoint); // one evaluation: the key and the fetcher belong to the same arguments
    const current = ++sequence;
    isFetching.value = true;
    try {
      const outcome = await queryOutcome(() =>
        client.fetchQuery<TRaw, Error, TRaw, QueryKey>({
          queryKey: read.key,
          queryFn: scopedQueryFn(client, read.queryFn),
          meta,
        }),
      );
      if (!outcome.ok) {
        if (current === sequence) {
          error.value = outcome.failure;
          isFetching.value = false;
        }
        return outcome;
      }
      const raw = outcome.value;
      const mapped = map ? map(raw) : (raw as unknown as TData);
      if (current === sequence) {
        error.value = null;
        data.value = mapped;
        isFetching.value = false;
      }
      return ResultExtensions.ok(mapped);
    } catch (caught) {
      if (current === sequence) {
        error.value = toApiFailure(caught);
        isFetching.value = false;
      }
      throw caught;
    }
  };

  const reset = (): void => {
    sequence += 1; // orphan any in-flight fetch — its late settle no longer writes state
    data.value = undefined;
    error.value = null;
    isFetching.value = false;
  };

  const unsubscribe = queryScope(client).subscribe(reset);
  onScopeDispose(() => {
    unsubscribe();
    reset();
  });
  return { data, isFetching, error, fetch, reset };
}
