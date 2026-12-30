// Declarative routing over vue-router, an optional peer: `createAppRouter`, root behaviors and helpers.

// Core wrapper + declarative model
export { createAppRouter, RouterHistoryMode, type CreateAppRouterOptions } from './CreateAppRouter';
export type {
  AppRoute,
  RouteConfig,
  RouteHandle,
  RouteHandleResolver,
  RouteMeta,
  RouteGuard,
  GuardContext,
  GuardDecision,
  LazyRoute,
  CrumbNode,
} from './RouteConfig';

// Root behaviors as router hooks, each returning its unregister function.
export { installDocumentTitle, type DocumentTitleOptions } from './DocumentTitle';
export { installDocumentMeta } from './DocumentMeta';
export { installRoutePersistence, clearPersistedRoute, type RoutePersistenceOptions } from './RoutePersistence';
export { installPageViewTracker, type PageView, type PageViewTrackerOptions } from './PageViewTracker';

// Components
export { default as RouteAnnouncer, type RouteAnnouncerProps } from './routeAnnouncer/RouteAnnouncer.vue';
export { default as NotFound, type NotFoundProps } from './notFound/NotFound.vue';
export { default as RoutePageHeader, type RoutePageHeaderProps } from './routePageHeader/RoutePageHeader.vue';
export { default as AppErrorBoundary, type AppErrorBoundaryProps } from './appErrorBoundary/AppErrorBoundary.vue';
export {
  default as NavigationProgress,
  type NavigationProgressProps,
} from './navigationProgress/NavigationProgress.vue';
export { default as ProgressProvider, type ProgressProviderProps } from '../../ProgressProvider.vue';
export { NavigationProgressMode, NavigationProgressVariant } from '../../NavigationProgressModes';
export {
  useNavigationProgress,
  provideNavigationProgress,
  createNavigationProgress,
  NavigationProgressKey,
  type NavigationProgressState,
} from '../../hooks/UseNavigationProgress';
export { useRouteNavigating } from './hooks/UseRouteNavigating';

// Typed paths + search params (generic builder only — apps declare their own `paths` registry over it)
export { definePath } from '../../Paths';
export type { PathBuilder, PathBuilderArgs, PathParamName, PathParams } from '../../Paths';
export { useTypedSearchParams, type TypedSearchParams } from './hooks/UseTypedSearchParams';
export { useListDetailRoute, type ListDetailRoute } from './hooks/UseListDetailRoute';

// Filters kept in the address — the router-free hooks, and the bindings that pass the app's router
export {
  useFilterAddress,
  useTextFilterAddress,
  type AddressQuery,
  type AddressRouter,
  type FilterAddress,
  type FilterAddressOptions,
  type FilterQuery,
  type TextFilter,
} from '../../hooks/UseFilterAddress';
export {
  useRouteFilterAddress,
  useRouteTextFilterAddress,
  type RouteFilterAddressOptions,
} from './hooks/UseRouteFilterAddress';

// Guards + returnUrl
export {
  requireAuth,
  buildSignInLocation,
  resolveReturnUrl,
  useReturnUrl,
  signInRedirect,
  type AuthGate,
  type ReturnUrlSource,
} from './Guards';

// Nav helpers
export { default as AppLink, type AppLinkProps } from './appLink/AppLink.vue';
export { default as AppNavLink, type AppNavLinkProps } from './appNavLink/AppNavLink.vue';
export { useBreadcrumbs, type RouteBreadcrumb } from './hooks/UseBreadcrumbs';
export { usePrefetch, prefetch, prefetchProps, type PrefetchProps } from './hooks/UsePrefetch';
export { useNavigationBlocker, BlockerState, type NavigationBlocker } from './hooks/UseNavigationBlocker';
export { lazyPage, lazyRoute, reloadOnChunkError } from './LazyRoute';
