// returnUrl round-trip — capture the page a user wanted before being bounced to sign-in,
// then restore them there after auth.
import { computed, toValue, type ComputedRef, type MaybeRefOrGetter } from 'vue';
import { useRoute, type LocationQuery, type Router } from 'vue-router';

import { ReturnUrlExtensions } from '../../../foundation/http';
import type { GuardContext, GuardDecision, RouteGuard } from './RouteConfig';

/** The shapes `resolveReturnUrl` reads a `returnUrl` out of — a query string, parsed params, or `route.query`. */
export type ReturnUrlSource = URLSearchParams | string | LocationQuery;

/**
 * Builds a route guard that allows activation when authenticated, else redirects to `signInPath`
 * with the attempted path, search and hash captured as a `returnUrl` query param for post-sign-in restore.
 *
 * Takes an `isAuthenticated` callback so the check stays app-owned — pass the bridge's, which waits for the
 * session to settle.
 *
 * @example
 * // { path: '/library', guard: requireAuth(() => bridge.isAuthenticated(), '/sign-in'), lazy: … }
 */
export function requireAuth(isAuthenticated: () => boolean | Promise<boolean>, signInPath = '/sign-in'): RouteGuard {
  return async (context: GuardContext): Promise<GuardDecision> => {
    if (await isAuthenticated()) return true;
    // vue-router hands guards a normalized location, not a `Request` — `fullPath` is already
    // `pathname + search + hash`.
    return { redirect: buildSignInLocation(signInPath, context.to.fullPath) };
  };
}

/**
 * Builds a sign-in location (`{signInPath}?returnUrl=…`) encoding the attempted path, search and hash.
 * `returnUrl` accepts a full URL, which keeps its path onward, or a root-relative `fullPath`.
 */
export function buildSignInLocation(signInPath: string, returnUrl: string): string {
  return `${signInPath}?returnUrl=${encodeURIComponent(toLocalUrl(returnUrl))}`;
}

/**
 * Creates a `bridge.subscribeExpired` listener that replaces the current route with `{signInPath}?returnUrl=…`.
 * Reads the router's own location, hash included, so a base path and memory history stay correct; restore with
 * `useReturnUrl`.
 */
export function signInRedirect(router: Pick<Router, 'currentRoute' | 'replace'>, signInPath = '/sign-in'): () => void {
  return () => {
    const from = router.currentRoute.value;
    if (from.path === signInPath) return;
    // The router reports a navigation error through `onError`; the caller is an expiry, not a navigation.
    router.replace(buildSignInLocation(signInPath, from.fullPath)).catch(() => undefined);
  };
}

/** Resolves the safe same-origin return URL from a `returnUrl` param; an unsafe or missing one gives `fallback`. */
export function resolveReturnUrl(search: ReturnUrlSource, fallback = '/'): string {
  const target = readReturnUrl(search);
  if (target === null) return fallback;
  return ReturnUrlExtensions.isLocal(target) ? target : fallback;
}

/**
 * Provides access to the safe post-sign-in return URL read from the current URL's `returnUrl` param.
 *
 * Returns a `ComputedRef`, not a bare string — the value has to track `route.query`.
 */
export function useReturnUrl(fallback: MaybeRefOrGetter<string> = '/'): ComputedRef<string> {
  const route = useRoute();
  return computed(() => resolveReturnUrl(route.query, toValue(fallback)));
}

/** @internal Reads the raw `returnUrl` value out of any supported source, or `null` when absent. */
function readReturnUrl(search: ReturnUrlSource): string | null {
  if (typeof search === 'string') return new URLSearchParams(search).get('returnUrl');
  if (search instanceof URLSearchParams) return search.get('returnUrl');
  const value = search.returnUrl;
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

/** @internal Reduces a full (or root-relative) URL to its `pathname + search + hash`, dropping any origin. */
function toLocalUrl(from: string): string {
  const url = new URL(from, 'http://localhost');
  return url.pathname + url.search + url.hash;
}
