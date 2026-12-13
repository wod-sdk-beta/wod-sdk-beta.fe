import { queryScope, scopedQueryFn } from '../QueryLifetime';
import { ResultExtensions, type Result } from '../../../../foundation/results';
import { onScopeDispose, shallowRef, toValue, type MaybeRefOrGetter, type Ref } from 'vue';
import { useQueryClient, type QueryKey } from '@tanstack/vue-query';

import type { ApiFailure } from '../../../../foundation/http';

import type { AppQueryMeta } from '../CreateQueryClient';
import type { Endpoint } from '../Endpoints';
import { toApiFailure, queryOutcome } from '../QueryOutcome';

/**
 * Defines options for `useAppLazyQuery` — `TRaw` first so it infers from the endpoint and `TData` defaults to it when
 * `map` is absent.
 */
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
  /** The mapped payload from the latest settled `fetch()`, or `undefined` while idle. */
  readonly data: Ref<TData | undefined>;

  /** True while a `fetch()` is in flight. */
  readonly loading: Ref<boolean>;

  /** The latest failure coerced to `ApiFailure`, or `null`. */
  readonly error: Ref<ApiFailure | null>;

  /** Runs the request on demand; returns the mapped success or expected failure. */
  readonly fetch: () => Promise<Result<TData, ApiFailure>>;

  /** Returns the hook to its idle state and orphans any in-flight call. */
  readonly reset: () => void;
}

/**
 * Manages an imperative query — does not fetch on mount; `fetch()` runs the request on demand,
 * caching by the endpoint's key via the client (which dedupes concurrent calls and serves a still-fresh cache entry
 * without refetching — the client's `staleTime` window applies). Drives local `data`/`loading`/`error`
 * state with latest-call-wins semantics: a slower earlier `fetch()` (or one orphaned by `reset`) never
 * overwrites newer state, though every call's promise still settles with its own outcome. `fetch()`
 * returns the mapped success or expected failure, while `error` holds the coerced `ApiFailure`.
 * For fetch-on-submit / export-on-click flows. `reset` returns it to the idle state.
 */
export function useAppLazyQuery<TRaw, TData = TRaw>({
  endpoint,
  map,
  meta,
}: UseAppLazyQueryOptions<TRaw, TData>): UseAppLazyQueryReturn<TData> {
  const client = useQueryClient();

  const data = shallowRef<TData | undefined>(undefined);
  const loading = shallowRef(false);
  const error = shallowRef<ApiFailure | null>(null);

  // Sequences fetches so only the LATEST call writes state — a slow earlier fetch (or one orphaned
  // by `reset`) settling late must not clobber newer data or resurrect a reset hook. The returned
  // promise still settles with its own outcome for every caller. A plain local: never
  // rendered, so reactivity would be waste.
  let sequence = 0;

  const fetch = async (): Promise<Result<TData, ApiFailure>> => {
    const current = ++sequence;
    const read = toValue(endpoint); // one evaluation: the key and the fetcher belong to the same arguments
    loading.value = true;
    error.value = null;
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
          loading.value = false;
        }
        return outcome;
      }
      const raw = outcome.value;
      const mapped = map ? map(raw) : (raw as unknown as TData);
      if (current === sequence) {
        data.value = mapped;
        loading.value = false;
      }
      return ResultExtensions.ok(mapped);
    } catch (caught) {
      if (current === sequence) {
        error.value = toApiFailure(caught);
        loading.value = false;
      }
      throw caught;
    }
  };

  const reset = (): void => {
    sequence += 1; // orphan any in-flight fetch — its late settle no longer writes state
    data.value = undefined;
    error.value = null;
    loading.value = false;
  };

  const unsubscribe = queryScope(client).subscribe(reset);
  onScopeDispose(() => {
    unsubscribe();
    reset();
  });
  return { data, loading, error, fetch, reset };
}
