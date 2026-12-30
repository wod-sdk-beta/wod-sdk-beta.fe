import type { MaybeRefOrGetter } from 'vue';
import type { QueryKey } from '@tanstack/vue-query';

import type { ApiFailure } from '../../../foundation/http';
import type { Result } from '../../../foundation/results';

/** Defines a typed endpoint — a query key fused with the fetcher that fills it. */
export interface Endpoint<TRaw> {
  /** The query key this endpoint caches under — the same key every consuming surface reads. */
  readonly key: QueryKey;

  /** Fetches the raw payload; receives the abort signal so the request cancels with the query. */
  readonly queryFn: (context: { signal: AbortSignal }) => Promise<Result<TRaw, ApiFailure>>;
}

/** Defines what a read hook takes: an endpoint, or one built from current values; `null` reads nothing. */
export type EndpointSource<TRaw> = MaybeRefOrGetter<Endpoint<TRaw> | null | undefined>;

/** Defines a paged endpoint: a key, a page fetcher and the server's paging rule. */
export interface InfiniteEndpoint<TPage, TParam = unknown> {
  /** The query key this endpoint caches under — the same key every consuming surface reads. */
  readonly key: QueryKey;

  /** Fetches one page for `pageParam`; receives the abort signal so the request cancels with the query. */
  readonly queryFn: (context: { pageParam: TParam; signal: AbortSignal }) => Promise<Result<TPage, ApiFailure>>;

  /** The param of the first page. */
  readonly initialPageParam: TParam;

  /** Derives the next page's param from the last page; `null` or `undefined` ends the list. */
  readonly getNextPageParam: (lastPage: TPage, allPages: ReadonlyArray<TPage>) => TParam | null | undefined;
}

/** Defines what `useAppInfiniteQuery` takes, as {@link EndpointSource} does. */
export type InfiniteEndpointSource<TPage, TParam = unknown> = MaybeRefOrGetter<
  InfiniteEndpoint<TPage, TParam> | null | undefined
>;

/** Defines a parameterized endpoint factory — call with the endpoint's args for a def keyed to them. */
export type EndpointFn<TArgs extends ReadonlyArray<unknown>, TRaw> = (...args: TArgs) => Endpoint<TRaw>;

/** Creates a typed endpoint, inferring `TRaw` from the fetcher. */
export function defineEndpoint<TRaw>(endpoint: Endpoint<TRaw>): Endpoint<TRaw> {
  return endpoint;
}

/** Creates a typed infinite endpoint; write `queryFn` before `getNextPageParam` so `lastPage` infers. */
export function defineInfiniteEndpoint<TPage, TParam>(
  endpoint: InfiniteEndpoint<TPage, TParam>,
): InfiniteEndpoint<TPage, TParam> {
  return endpoint;
}
