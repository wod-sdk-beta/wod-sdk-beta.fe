import type { Component } from 'vue';
import {
  createMemoryHistory,
  createRouter,
  createWebHashHistory,
  createWebHistory,
  type RouteRecordRaw,
  type Router,
  type RouterHistory as VueRouterHistory,
} from 'vue-router';

import { installDocumentMeta } from './DocumentMeta';
import { installDocumentTitle } from './DocumentTitle';
import { toAsyncComponent } from './LazyRoute';
import NotFound from './notFound/NotFound.vue';
import { installPageViewTracker, type PageView } from './PageViewTracker';
import { CatchAllPath, type AppRoute, type RouteConfig, type RouteGuard } from './RouteConfig';
import { installRouteGuards, RouteGuardsMeta, type CompiledGuards } from './RouteGuards';
import { installRoutePersistence, type RoutePersistenceOptions } from './RoutePersistence';
import { installRouteNavigating } from './hooks/UseRouteNavigating';
import { createScrollRestoration } from './ScrollRestoration';

/** The `RouteConfig` paths compiled to `CatchAllPath`. */
const WildcardPaths: ReadonlySet<string> = new Set(['*', '/*']);

/** A component for a guarded redirect without one, or vue-router would never match it and run its guards. */
const RedirectPlaceholder: Component = { name: 'RouteRedirect', render: () => null };

/** Defines the history strategy; named apart from vue-router's `RouterHistory` type. */
export const RouterHistoryMode = {
  /** Refers to the HTML5 History API — clean URLs (default). */
  Browser: 'browser',
  /** Refers to hash-based history — static hosting / file protocol. */
  Hash: 'hash',
  /** Refers to in-memory history — SSR and tests; no URL bar involvement. */
  Memory: 'memory',
} as const;

export type RouterHistoryMode = (typeof RouterHistoryMode)[keyof typeof RouterHistoryMode];

/** Options for `createAppRouter` — every field defaults sensibly; apps usually pass none. */
export interface CreateAppRouterOptions {
  /** A leading path prefix for every route — vue-router's history `base`. */
  readonly basename?: string;

  /** Overrides the built-in `*` catch-all page. */
  readonly notFound?: Component;

  /** Whether to restore scroll across navigations, true by default, for the window and scroll regions. */
  readonly restoreScroll?: boolean;

  /** The document-title suffix (usually the app name) applied on every navigation. */
  readonly titleSuffix?: string;

  /** The history strategy. Default `RouterHistoryMode.Browser` — and always memory history without a `window`. */
  readonly history?: RouterHistoryMode;

  /** Emits a page-view on each navigation — an analytics sink; when set, installs a page-view tracker. */
  readonly onPageView?: (view: PageView) => void;

  /** Reopens the app at its last path when it starts at `/`. Off unless set. */
  readonly routePersistence?: RoutePersistenceOptions;
}

/** Normalizes a route's `guard` (one or a chain) into an array. */
function toGuards(guard: AppRoute['guard']): ReadonlyArray<RouteGuard> {
  if (!guard) return [];
  return ([] as Array<RouteGuard>).concat(guard);
}

/** Maps one `AppRoute` (our model) to a vue-router `RouteRecordRaw`. */
function toRouteRecord(route: AppRoute, isRoot: boolean): RouteRecordRaw {
  const { path, index, component, layout, lazy, redirect, guard, handle, errorComponent, children, id } = route;

  const guards = toGuards(guard);

  const record: Record<string, unknown> = { path: toPath(path, index, isRoot) };

  if (id !== undefined) record.name = id;
  // The native `redirect` runs before guards, so it is used only for a route without guards.
  if (guards.length === 0 && redirect !== undefined) record.redirect = redirect;

  if (lazy) record.component = toAsyncComponent(lazy);
  else if (component ?? layout) record.component = component ?? layout;
  else if (guards.length > 0 && redirect !== undefined && !children) record.component = RedirectPlaceholder;

  // `handle` becomes native `meta`; the guards ride under a symbol key.
  const meta: Record<string | symbol, unknown> = { ...handle, ...(errorComponent ? { errorComponent } : {}) };
  if (guards.length > 0) meta[RouteGuardsMeta] = { guards, redirect } satisfies CompiledGuards;
  if (Reflect.ownKeys(meta).length > 0) record.meta = meta;

  if (children) record.children = children.map((child) => toRouteRecord(child, false));

  // Asserted, since `RouteRecordRaw`'s union members exclude each other.
  return record as unknown as RouteRecordRaw;
}

/** Resolves the record's `path` — index routes are the empty child, a pathless layout depends on depth. */
function toPath(path: string | undefined, index: boolean | undefined, isRoot: boolean): string {
  if (index) return '';
  if (path !== undefined) return WildcardPaths.has(path) ? CatchAllPath : path;
  // A pathless layout becomes a record adding no segment.
  return isRoot ? '/' : '';
}

/** Builds the history the router runs on — memory without a `window`, so SSR never touches `window.location`. */
function toHistory(options: CreateAppRouterOptions): VueRouterHistory {
  const { basename, history } = options;
  if (typeof window === 'undefined' || history === RouterHistoryMode.Memory) return createMemoryHistory(basename);
  if (history === RouterHistoryMode.Hash) return createWebHashHistory(basename);
  return createWebHistory(basename);
}

/** Builds the app's router from a `RouteConfig`: scrolling, the catch-all, guards and root behaviors. */
export function createAppRouter(config: RouteConfig, options: CreateAppRouterOptions = {}): Router {
  const routes: Array<RouteRecordRaw> = config.map((route) => toRouteRecord(route, true));
  routes.push({ path: CatchAllPath, component: options.notFound ?? NotFound } as RouteRecordRaw);

  const scroll = (options.restoreScroll ?? true) ? createScrollRestoration() : undefined;
  const router = createRouter({
    history: toHistory(options),
    routes,
    scrollBehavior: scroll?.scrollBehavior,
  });
  // Before the guards, so they answer for the page the app reopens at and never for the `/` it started on.
  if (options.routePersistence) installRoutePersistence(router, options.routePersistence);
  installRouteGuards(router);
  scroll?.install(router);

  // Installed eagerly, so auto progress sees the first navigation.
  installRouteNavigating(router);

  installDocumentTitle(router, { suffix: options.titleSuffix });
  installDocumentMeta(router);
  if (options.onPageView) installPageViewTracker(router, { onPageView: options.onPageView });

  return router;
}
