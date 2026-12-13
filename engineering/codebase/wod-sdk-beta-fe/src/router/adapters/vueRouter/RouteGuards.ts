import type { RouteLocationNormalized, RouteLocationRaw, Router } from 'vue-router';

import type { RouteGuard } from './RouteConfig';

/** The meta key a compiled record carries its guards under; a symbol, so no app `handle` key collides with it. */
export const RouteGuardsMeta: unique symbol = Symbol('wod.routeGuards');

/** Defines what a compiled record carries under `RouteGuardsMeta`. */
export interface CompiledGuards {
  /** The record's guards, in the order the app wrote them. */
  readonly guards: ReadonlyArray<RouteGuard>;

  /** The record's own `redirect`, run after its guards pass. */
  readonly redirect?: RouteLocationRaw;
}

/**
 * Runs every matched record's guards from one `beforeEach`, outermost first, on every navigation. Returns the
 * unregister function.
 *
 * vue-router's record-level guard runs on entry only: a param, query or hash change, or a move between a layout's
 * children, never reaches it, so a layout guard would miss a sign-out on the next link. One `beforeEach` has no gap.
 *
 * Every guard of a navigation shares one `AbortSignal`, aborted when a newer navigation starts. A record's `redirect`
 * runs after its guards, and only while that record is the deepest match: a parent with children must not redirect
 * its own children. A throwing guard fails the navigation through `router.onError`.
 */
export function installRouteGuards(router: Router): () => void {
  let current: AbortController | undefined;

  // Two parameters on purpose — vue-router reads `guard.length` to decide whether the guard uses the
  // legacy `next` callback or returns its verdict. A third parameter would silently hang navigation.
  return router.beforeEach(async (to, from) => {
    current?.abort();
    const controller = new AbortController();
    current = controller;

    for (const record of to.matched) {
      const compiled = readCompiled(record);
      if (!compiled) continue;

      for (const guard of compiled.guards) {
        const decision = await guard({ to, from, params: to.params, signal: controller.signal });
        // A superseded navigation is already gone: a wait that ended `false` because of the abort is not a verdict.
        if (controller.signal.aborted) return false;
        if (decision !== true) return decision.redirect;
      }

      if (compiled.redirect !== undefined && record === to.matched[to.matched.length - 1]) return compiled.redirect;
    }

    return true;
  });
}

/** @internal Reads the guards `createAppRouter` compiled onto a matched record, or `undefined` when it has none. */
function readCompiled(record: RouteLocationNormalized['matched'][number]): CompiledGuards | undefined {
  return record.meta[RouteGuardsMeta] as CompiledGuards | undefined;
}
