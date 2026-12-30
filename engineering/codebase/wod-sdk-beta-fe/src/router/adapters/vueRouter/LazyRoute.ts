import { defineComponent, h, type Component } from 'vue';
import { useRoute, useRouter, type RouteLocationNormalizedLoaded, type Router } from 'vue-router';

import { sleep } from '../../../foundation/async/Sleep';
import type { LazyRoute } from './RouteConfig';

/** The pause before a failed code-split import is retried once. */
const RetryDelayMs = 300;

/** Reloads the page for the current chunk manifest, the last resort; no-op without a `window`. */
export function reloadOnChunkError(): void {
  if (typeof window === 'undefined') return;
  window.location.reload();
}

/** Retries a failed chunk load once, as after a redeploy, before rejecting. */
export function lazyRoute(importer: LazyRoute): LazyRoute {
  return async () => {
    try {
      return await importer();
    } catch {
      await sleep(RetryDelayMs);
      return importer();
    }
  };
}

/** Code-splits a page and gives it props decoded from the route, so the page never reads the router. */
export function lazyPage<TProps extends Record<string, unknown>>(
  importer: () => Promise<{ default: Component }>,
  decode: (route: RouteLocationNormalizedLoaded, router: Router) => TProps,
): LazyRoute {
  return lazyRoute(async () => {
    const page = (await importer()).default;
    return {
      default: defineComponent({
        name: 'LazyPageProps',
        setup() {
          const route = useRoute();
          const router = useRouter();
          return () => h(page, decode(route, router));
        },
      }),
    };
  });
}

/** @internal Normalizes a lazy module into the component vue-router's loader expects. */
export function toAsyncComponent(lazy: LazyRoute): () => Promise<Component> {
  return async () => {
    const module = await lazy();
    return 'default' in module ? module.default : module.Component;
  };
}
