import { computed, inject, shallowRef, type ComputedRef, type ShallowRef } from 'vue';
import { routerKey, type Router } from 'vue-router';

/* One busy flag per router, set and cleared by global hooks; a counter would drift on redirects. */
const registry = new WeakMap<Router, ShallowRef<boolean>>();

/** @internal Installs the hooks once per router and returns the flag. */
export function installRouteNavigating(router: Router): ShallowRef<boolean> {
  const existing = registry.get(router);
  if (existing) return existing;

  const busy = shallowRef(false);
  registry.set(router, busy);

  router.beforeEach(() => {
    busy.value = true;
  });
  router.afterEach(() => {
    busy.value = false;
  });
  router.onError(() => {
    busy.value = false;
  });

  return busy;
}

/** Reports whether a navigation is in flight, always `false` without a router. */
export function useRouteNavigating(router?: Router): ComputedRef<boolean> {
  const resolved = router ?? inject(routerKey, null);
  if (!resolved) return computed(() => false);
  const busy = installRouteNavigating(resolved);
  return computed(() => busy.value);
}
