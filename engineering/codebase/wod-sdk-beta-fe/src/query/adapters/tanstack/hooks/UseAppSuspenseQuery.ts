import { scopedQueryFn, useQueryRevision } from '../QueryLifetime';
import { toValue, type MaybeRefOrGetter, type Ref } from 'vue';
import { useQuery, useQueryClient, type QueryKey } from '@tanstack/vue-query';

import type { AppQueryMeta } from '../CreateQueryClient';
import type { Endpoint } from '../Endpoints';

/**
 * Defines a suspenseful query — an endpoint, and an optional raw→view mapper. `TRaw` first so it infers from the
 * endpoint; `TData` defaults to it when `map` is absent.
 */
export interface AppSuspenseQueryOptions<TRaw, TData = TRaw> {
  /**
   * The read — an `Endpoint`, or a ref or getter that builds one; a getter re-reads on every dependency change. A
   * suspended read always has an endpoint: awaiting a read that never starts would never settle.
   */
  readonly endpoint: MaybeRefOrGetter<Endpoint<TRaw>>;

  /** Maps the raw fetched shape to the view shape; identity when omitted. */
  readonly map?: (raw: TRaw) => TData;

  /**
   * Metadata for the global `onError` seam — `suppressGlobalError: true` keeps this query's failures
   * out (boundary-handled errors would otherwise double-surface).
   */
  readonly meta?: AppQueryMeta;
}

/** Represents a resolved suspenseful query — `data` is already filled when the composable resolves. */
export interface AppSuspenseQueryReturn<TData> {
  /** The resolved payload. Defined on resolve, and kept live afterwards. */
  readonly data: Ref<TData>;

  /** Refetches the query. */
  readonly refetch: () => unknown;
}

/**
 * Manages a suspenseful query — the composable AWAITS the first resolution, so a `<script setup>`
 * that awaits it suspends until data is there.
 *
 * ```vue
 * <script setup lang="ts">
 * const { data } = await useAppSuspenseQuery({ endpoint: userEndpoint });
 * </script>
 * ```
 *
 * `@tanstack/vue-query` ships no `useSuspenseQuery` — Vue suspends on an async `setup()` rather than
 * on a thrown promise, so the library exposes `suspense()` on the query result and this awaits it.
 * That makes this composable ASYNC where React's was synchronous, the one shape change the two
 * suspense models force.
 *
 * The caller still owns both boundaries: a `<Suspense>` for loading, and an error boundary for
 * failure — a rejected query rejects this promise and bubbles past the hook.
 */
export async function useAppSuspenseQuery<TRaw, TData = TRaw>({
  endpoint,
  map,
  meta,
}: AppSuspenseQueryOptions<TRaw, TData>): Promise<AppSuspenseQueryReturn<TData>> {
  const client = useQueryClient();
  const revision = useQueryRevision(client);
  const query = useQuery<TRaw, Error, TData, QueryKey>(() => {
    void revision.value; // a session change rebinds the observer to the cleared cache
    const read = toValue(endpoint);
    return { queryKey: read.key, queryFn: scopedQueryFn(client, read.queryFn), select: map, meta };
  });

  const result = await query.suspense();
  if (result.error) throw result.error; // `suspense()` settles on failure too — rethrow for the boundary

  // `data` is `Ref<TData | undefined>` in general; the await above is what makes it defined here.
  return { data: query.data as Ref<TData>, refetch: query.refetch };
}
