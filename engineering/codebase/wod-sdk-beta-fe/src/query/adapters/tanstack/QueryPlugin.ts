import type { Plugin } from 'vue';
import { VueQueryPlugin, type QueryClient } from '@tanstack/vue-query';

/** Provides the `QueryClient` to the whole app; `QueryProvider` does the same for a subtree. */
export function queryPlugin(client: QueryClient): Plugin {
  return {
    install(app) {
      app.use(VueQueryPlugin, { queryClient: client });
    },
  };
}
