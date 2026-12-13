import type { ApiFailure } from '../../../foundation/http';
import type { Result } from '../../../foundation/results';
// Typed endpoint definitions — the generic core of a query-factory registry (the data-layer
// `definePath`). An app declares per-resource factories over `defineEndpoint`
// (`const codesApi = { list: (q?: string) => defineEndpoint({ key: …, queryFn: … }) }`); this module
// owns only the typing core — key + fetcher declared once, together, so the pairing can never desync.
// A def is a plain `{ key, queryFn }`. Every read hook takes it as `endpoint` (an endpoint, or a ref or getter that
// builds one), never as a spread def: `useAppQuery`, `useAppSuspenseQuery`, `useAppLazyQuery`, `useAppPaginatedQuery`
// (the page is one of the factory's arguments), `useAppInfiniteQuery` (an `InfiniteEndpoint`, which also carries the
// server's paging rule) and `useAppQueries` (`endpoints`, a list of them). `usePrefetchQuery` / `prefetchProps` /
// `useQueryCache().prefetch` take an `Endpoint` too.
// The house query adapters unwrap Result at the TanStack rejection boundary; raw vendor fetchers
// must explicitly adapt the outcome rather than cache the Result object as payload.
// Mutations stay plain client calls into `useAppMutation` — no def shape for writes (an
// `useOptimisticMutation` target may reuse a def's `key` to locate the cached read it patches).

import type { MaybeRefOrGetter } from 'vue';
import type { QueryKey } from '@tanstack/vue-query';

/** Defines a typed endpoint — a query key fused with the fetcher that fills it. */
export interface Endpoint<TRaw> {
  /** The query key this endpoint caches under — the same key every consuming surface reads. */
  readonly key: QueryKey;

  /** Fetches the raw payload; receives the abort signal so the request cancels with the query. */
  readonly queryFn: (context: { signal: AbortSignal }) => Promise<Result<TRaw, ApiFailure>>;
}

/**
 * Defines the read a query hook takes: an endpoint, or a ref or getter that builds one from current values; `null` or
 * `undefined` reads nothing. Build it with a factory over plain values and call that factory in the getter:
 * `(id: string) => defineEndpoint({ key: ['item', id], queryFn: ({ signal }) => api.get(id, { signal }) })`. The hook
 * keeps each evaluated endpoint's key and fetcher together, so a fetcher that read a ref when it ran would fetch
 * another argument than its key names.
 */
export type EndpointSource<TRaw> = MaybeRefOrGetter<Endpoint<TRaw> | null | undefined>;

/**
 * Defines a paged endpoint — a key, the fetcher of one page, and the server's paging rule. The paging rule belongs to
 * the endpoint, so every read of the key pages the same way.
 */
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

/**
 * Defines the read `useAppInfiniteQuery` takes: an infinite endpoint, or a ref or getter that builds one from current
 * values; `null` or `undefined` reads nothing. Build it with a factory over plain values, as for
 * {@link EndpointSource}.
 */
export type InfiniteEndpointSource<TPage, TParam = unknown> = MaybeRefOrGetter<
  InfiniteEndpoint<TPage, TParam> | null | undefined
>;

/** Defines a parameterized endpoint factory — call with the endpoint's args for a def keyed to them. */
export type EndpointFn<TArgs extends ReadonlyArray<unknown>, TRaw> = (...args: TArgs) => Endpoint<TRaw>;

/**
 * Creates a typed endpoint definition — constrains the shape, infers `TRaw` from the fetcher, and
 * returns the def unchanged (pure typing; deleting the call leaves valid code).
 */
export function defineEndpoint<TRaw>(endpoint: Endpoint<TRaw>): Endpoint<TRaw> {
  return endpoint;
}

/**
 * Creates a typed infinite endpoint definition — constrains the shape, infers `TPage` from the page fetcher and
 * `TParam` from `initialPageParam`, and returns it unchanged (pure typing). Write `queryFn` before `getNextPageParam`
 * so `lastPage` infers from the fetcher.
 */
export function defineInfiniteEndpoint<TPage, TParam>(
  endpoint: InfiniteEndpoint<TPage, TParam>,
): InfiniteEndpoint<TPage, TParam> {
  return endpoint;
}
