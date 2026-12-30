import { toValue, type MaybeRefOrGetter, type Ref } from 'vue';
import { useQuery, useQueryClient, type QueryKey } from '@tanstack/vue-query';

import type { AppQueryMeta } from '../CreateQueryClient';
import type { Endpoint } from '../Endpoints';
import { scopedQueryFn, useQueryRevision } from '../QueryLifetime';

/** Defines a suspense query: an endpoint and an optional mapper. */
export interface AppSuspenseQueryOptions<TRaw, TData = TRaw> {
  /** The endpoint to read; a suspended read always has one, or it would never settle. */
  readonly endpoint: MaybeRefOrGetter<Endpoint<TRaw>>;

  /** Maps the raw fetched shape to the view shape; identity when omitted. */
  readonly map?: (raw: TRaw) => TData;

  /** Metadata for the global `onError`; `suppressGlobalError: true` avoids reporting twice. */
  readonly meta?: AppQueryMeta;
}

/** Represents a resolved suspenseful query — `data` is already filled when the composable resolves. */
export interface AppSuspenseQueryReturn<TData> {
  /** The resolved payload. Defined on resolve, and kept live afterwards. */
  readonly data: Ref<TData>;

  /** Refetches the query. */
  readonly refetch: () => unknown;
}

/** A query awaited in `<script setup>`; give it `<Suspense>` and an error boundary. */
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
