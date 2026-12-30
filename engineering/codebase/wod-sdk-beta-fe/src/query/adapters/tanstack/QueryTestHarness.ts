import { createApp, defineComponent, type App, type Component } from 'vue';
import { QueryClient } from '@tanstack/vue-query';
import { mount, type ComponentMountingOptions, type GlobalMountOptions, type VueWrapper } from '@vue/test-utils';

import { queryPlugin } from './QueryPlugin';

const GcTimeMs = Infinity;

/** Creates a `QueryClient` tuned for tests — retries off, no gc eviction, no focus-refetch. */
export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: GcTimeMs, refetchOnWindowFocus: false },
      mutations: { retry: false },
    },
  });
}

/** Defines options for `mountWithQuery` — `@vue/test-utils` mounting options plus the client to provide. */
export type MountWithQueryOptions<T> = ComponentMountingOptions<T> & {
  /** The client to provide; a fresh test client when omitted. */
  readonly client?: QueryClient;
};

/** Represents the `@vue/test-utils` wrapper augmented with the `QueryClient` it was mounted against. */
export type MountWithQueryControls = VueWrapper & { readonly client: QueryClient };

/** Mounts `component` with a query client provided, returning the wrapper and the client. */
export function mountWithQuery<T>(
  component: T,
  options: MountWithQueryOptions<T> = {} as MountWithQueryOptions<T>,
): MountWithQueryControls {
  const { client = createTestQueryClient(), ...rest } = options;
  const globalOptions: GlobalMountOptions = (rest as { global?: GlobalMountOptions }).global ?? {};

  const wrapper = mount(component as never, {
    ...(rest as object),
    global: { ...globalOptions, plugins: [...(globalOptions.plugins ?? []), queryPlugin(client)] },
  }) as VueWrapper;

  return Object.assign(wrapper, { client });
}

/** The mounting options that provide a query client, to spread into `mount`. */
export function createQueryWrapper(client: QueryClient = createTestQueryClient()): {
  global: GlobalMountOptions;
} {
  return { global: { plugins: [queryPlugin(client)] } };
}

/** Represents a composable run under a query client — its return value plus the teardown. */
export interface RunWithQueryControls<T> {
  /** Whatever the composable returned. */
  readonly result: T;

  /** The client it ran against. */
  readonly client: QueryClient;

  /** The host app, for `app.config` tweaks. */
  readonly app: App;

  /** Tears the host app down — runs `onScopeDispose` / `onUnmounted` cleanups. */
  readonly unmount: () => void;
}

/** Runs a composable in a throwaway app with a query client; needs a DOM. */
export function runWithQuery<T>(
  composable: () => T,
  client: QueryClient = createTestQueryClient(),
): RunWithQueryControls<T> {
  let result!: T;

  const host: Component = defineComponent({
    name: 'QueryComposableHost',
    setup() {
      result = composable();
      return () => null;
    },
  });

  const app = createApp(host);
  app.use(queryPlugin(client));
  app.mount(document.createElement('div'));

  return { result, client, app, unmount: () => app.unmount() };
}
