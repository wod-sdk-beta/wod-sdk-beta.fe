// @internal Shared readers over a matched route's `handle`, kept in native `meta`.

import type { RouteLocationNormalized, RouteParamsGeneric } from 'vue-router';

import type { RouteHandle, RouteHandleResolver } from './RouteConfig';

/** The part of a location these readers need, which both route location types satisfy. */
export interface MatchedRoute {
  readonly matched: ReadonlyArray<{ readonly meta: unknown }>;
}

/** A matched record's `meta`, read back as the `RouteHandle` it was authored as. */
export function toHandle(meta: unknown): RouteHandle | undefined {
  return (meta ?? undefined) as RouteHandle | undefined;
}

/** Reads the deepest matched route's handle value — the innermost match wins. */
export function deepestHandleValue<TValue>(
  route: MatchedRoute,
  read: (handle: RouteHandle) => TValue | undefined,
): TValue | undefined {
  for (let index = route.matched.length - 1; index >= 0; index -= 1) {
    const handle = toHandle(route.matched[index]?.meta);
    const value = handle ? read(handle) : undefined;
    if (value !== undefined) return value;
  }
  return undefined;
}

/** Resolves a literal or resolver handle value; `undefined` falls through to a shallower match. */
export function resolveHandleValue<TValue>(
  value: TValue | RouteHandleResolver<TValue> | undefined,
  route: MatchedRoute,
): TValue | undefined {
  if (typeof value !== 'function') return value;
  // Widened for the loaded location type; the resolver's own signature stays concrete.
  return (value as RouteHandleResolver<TValue>)(route as RouteLocationNormalized);
}

/* A vue-router `:name` parameter with an optional regexp group and modifier. */
const ParamPattern = /:([A-Za-z0-9_]+)(?:\([^)]*\))?[?*+]?/g;

/** Fills a matched record's path pattern, such as `/projects/:id`, with the active params. */
export function resolveMatchedPath(pattern: string, params: RouteParamsGeneric): string {
  return pattern.replace(ParamPattern, (match, name: string) => {
    const value = params[name];
    if (value === undefined) return match;
    return Array.isArray(value) ? value.map(encodeURIComponent).join('/') : encodeURIComponent(value);
  });
}
