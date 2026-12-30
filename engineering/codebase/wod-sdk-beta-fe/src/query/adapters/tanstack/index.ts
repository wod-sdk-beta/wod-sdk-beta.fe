// The data layer over TanStack Query, an optional peer: house defaults, Result-aware hooks and prefetch.

// Foundation
export {
  createQueryClient,
  type CreateQueryClientOptions,
  type AppQueryClient,
  type AppQueryMeta,
  type QueryErrorContext,
} from './CreateQueryClient';
export { queryPlugin } from './QueryPlugin';
export { default as QueryProvider, type QueryProviderProps } from './QueryProvider.vue';
export { toApiFailure } from './QueryOutcome';
export {
  defineEndpoint,
  defineInfiniteEndpoint,
  type Endpoint,
  type EndpointFn,
  type EndpointSource,
  type InfiniteEndpoint,
  type InfiniteEndpointSource,
} from './Endpoints';

export type { AppReadState } from './ReadState';

// Core composables
export { useAppQuery, type UseAppQueryOptions, type UseAppQueryReturn } from './hooks/UseAppQuery';
export {
  useAppInfiniteQuery,
  type UseAppInfiniteQueryOptions,
  type UseAppInfiniteQueryReturn,
} from './hooks/UseAppInfiniteQuery';
export { useAppMutation, type UseAppMutationOptions, type UseAppMutationReturn } from './hooks/UseAppMutation';
export {
  useOptimisticMutation,
  type UseOptimisticMutationOptions,
  type OptimisticTarget,
} from './hooks/UseOptimisticMutation';
export {
  useAppQueries,
  type UseAppQueriesOptions,
  type UseAppQueriesReturn,
  type AppQueryState,
} from './hooks/UseAppQueries';
export {
  useAppPaginatedQuery,
  type UseAppPaginatedQueryOptions,
  type UseAppPaginatedQueryReturn,
} from './hooks/UseAppPaginatedQuery';
export { PageExtensions } from '../../PageExtensions';
export { useRefresh, type UseRefreshOptions, type UseRefreshReturn } from '../../UseRefresh';
export { useAppLazyQuery, type UseAppLazyQueryOptions, type UseAppLazyQueryReturn } from './hooks/UseAppLazyQuery';
export { useQueryCache, type QueryCacheApi } from './hooks/UseQueryCache';

// Prefetch + suspense
export { usePrefetchQuery, prefetchQueryProps, type PrefetchQueryProps } from './hooks/UsePrefetchQuery';
export {
  useAppSuspenseQuery,
  type AppSuspenseQueryOptions,
  type AppSuspenseQueryReturn,
} from './hooks/UseAppSuspenseQuery';

// Integrations
export { QueryProgressBridge, useQueryProgressBridge } from './QueryProgressBridge';
