// Keeps the wanted page across the sign-in redirect and restores it afterwards.
import { computed, toValue, type ComputedRef, type MaybeRefOrGetter } from 'vue';
import { useRoute, type LocationQuery, type Router } from 'vue-router';

import { ReturnUrlExtensions } from '../../../foundation/http';
import type { GuardContext, GuardDecision, RouteGuard } from './RouteConfig';

/** The shapes `resolveReturnUrl` reads a `returnUrl` out of — a query string, parsed params, or `route.query`. */
export type ReturnUrlSource = URLSearchParams | string | LocationQuery;

/** @internal The query key that holds the page wanted before a redirect to sign-in. */
export const ReturnUrlKey = 'returnUrl';

/** Defines what `requireAuth` asks, such as an `AuthBridge`: whether signed in, once settled. */
export interface AuthGate {
  readonly isAuthenticated: (signal: AbortSignal) => boolean | Promise<boolean>;
}

/** Builds a guard that sends a signed-out visitor to sign-in with the attempted path as `returnUrl`. */
export function requireAuth(gate: AuthGate, signInPath = '/sign-in'): RouteGuard {
  return async (context: GuardContext): Promise<GuardDecision> => {
    if (await gate.isAuthenticated(context.signal)) return true;
    // `fullPath` already holds the path, search and hash.
    return { redirect: buildSignInLocation(signInPath, context.to.fullPath) };
  };
}

/** Builds `{signInPath}?returnUrl=…` from a full URL or a root-relative `fullPath`. */
export function buildSignInLocation(signInPath: string, returnUrl: string): string {
  return `${signInPath}?${ReturnUrlKey}=${encodeURIComponent(toLocalUrl(returnUrl))}`;
}

/** Creates a session-expiry listener that replaces the route with the sign-in location. */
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

/** The safe return URL from the current `returnUrl` parameter, following the route. */
export function useReturnUrl(fallback: MaybeRefOrGetter<string> = '/'): ComputedRef<string> {
  const route = useRoute();
  return computed(() => resolveReturnUrl(route.query, toValue(fallback)));
}

/** @internal Reads the raw `returnUrl` value out of any supported source, or `null` when absent. */
function readReturnUrl(search: ReturnUrlSource): string | null {
  if (typeof search === 'string') return new URLSearchParams(search).get(ReturnUrlKey);
  if (search instanceof URLSearchParams) return search.get(ReturnUrlKey);
  const value = search[ReturnUrlKey];
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

/** @internal Reduces a full (or root-relative) URL to its `pathname + search + hash`, dropping any origin. */
function toLocalUrl(from: string): string {
  const url = new URL(from, 'http://localhost');
  return url.pathname + url.search + url.hash;
}
