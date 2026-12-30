import type { Component, VNode } from 'vue';
import type { RouteLocationNormalized, RouteLocationRaw, RouteParamsGeneric } from 'vue-router';

/** @internal The path a `*` route compiles to, since vue-router throws on a bare `*`. */
export const CatchAllPath = '/:pathMatch(.*)*';

/** Defines a breadcrumb label. */
export type CrumbNode = string | VNode;

/** Defines per-route meta tags; an `og:` key is written as `property`, any other as `name`. */
export interface RouteMeta {
  /** The meta description for this route. */
  readonly description?: string;

  readonly [key: string]: string | undefined;
}

/** Defines a route value computed from the location; it runs on every navigation, so never fetch. */
export type RouteHandleResolver<TValue> = (route: RouteLocationNormalized) => TValue | undefined;

/** Defines the outcome of a route guard — `true` to allow activation, or a location to redirect to. */
export type GuardDecision = true | { readonly redirect: RouteLocationRaw };

/** Defines the context a route guard receives. */
export interface GuardContext {
  /** The location being navigated to. */
  readonly to: RouteLocationNormalized;

  /** The location being navigated from. */
  readonly from: RouteLocationNormalized;

  /** The matched path params — the same object as `to.params`. */
  readonly params: RouteParamsGeneric;

  /** Aborted when a newer navigation supersedes this one — pass it to every wait. */
  readonly signal: AbortSignal;
}

/** Defines a route guard — runs before a navigation to its route or a child; returns allow (`true`) or a redirect. */
export type RouteGuard = (context: GuardContext) => GuardDecision | Promise<GuardDecision>;

/** Defines per-route metadata for breadcrumbs, title and analytics, compiled into `meta`. */
export interface RouteHandle {
  /** The breadcrumb label for this route. */
  readonly crumb?: CrumbNode;

  /** The document title for this route, or a resolver against the active location. */
  readonly title?: string | RouteHandleResolver<string>;

  /** The line `RoutePageHeader` shows under the title, or a resolver; falls back to `meta.description`. */
  readonly description?: string | RouteHandleResolver<string>;

  /** The per-route meta tags (description / og) for the document head, or a resolver against the active location. */
  readonly meta?: RouteMeta | RouteHandleResolver<RouteMeta>;

  readonly [key: string]: unknown;
}

/** Defines a code-split route module — resolves to a `default` or a named `Component` export. */
export type LazyRoute = () => Promise<{ default: Component } | { Component: Component }>;

/** Defines the route an app declares; `createAppRouter` compiles it and appends the catch-all. */
export interface AppRoute {
  /** The path segment, relative to the parent. Omit for a pathless layout route. */
  readonly path?: string;

  /** Renders in the parent's `<RouterView>` — compiles to a child with `path: ''`. Mutually exclusive with `path`. */
  readonly index?: boolean;

  /** The eager component. Use `lazy` to code-split instead. */
  readonly component?: Component;

  /** A `*Layout` rendering a `<RouterView>`; an alias of `component`, kept for the React authoring shape. */
  readonly layout?: Component;

  /** A code-split module for this route — preferred for pages. */
  readonly lazy?: LazyRoute;

  /** Redirects elsewhere after the guards, only while this route is the deepest match. */
  readonly redirect?: RouteLocationRaw;

  /** Guards run before every navigation matching this route or a child, parents first. */
  readonly guard?: RouteGuard | ReadonlyArray<RouteGuard>;

  /** Per-route metadata (crumb / title / meta / app keys) — compiles to the record's `meta`. */
  readonly handle?: RouteHandle;

  /** A route-scoped error component; `AppErrorBoundary` renders it instead of its own fallback. */
  readonly errorComponent?: Component;

  /** Nested child routes. */
  readonly children?: ReadonlyArray<AppRoute>;

  /** A stable id — compiles to the record's `name`, vue-router's stable identity. */
  readonly id?: string;
}

/** Defines the full route tree an app passes to `createAppRouter`. */
export type RouteConfig = ReadonlyArray<AppRoute>;
