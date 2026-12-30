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
 * Runs every matched record's guards from one `beforeEach`, outermost first, on every navigation.
 * @remarks Guards share a signal aborted by a newer navigation; a throwing guard fails through `onError`.
 */
export function installRouteGuards(router: Router): () => void {
  let current: AbortController | undefined;

  // Two parameters exactly: vue-router reads `guard.length`, and a third would hang navigation.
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
