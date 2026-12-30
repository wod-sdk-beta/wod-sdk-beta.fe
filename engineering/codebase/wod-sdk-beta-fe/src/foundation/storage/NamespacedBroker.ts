// A `StorageBroker` decorator that prefixes every key, so features or tenants never collide.

import type { StorageBroker } from './StorageBroker';

/** The separator between a namespace and the caller's key. */
const NamespaceSeparator = ':';

/** Prefixes every key of `inner` with `namespace:`, keeping its `subscribe` when it has one. */
export function namespacedBroker(inner: StorageBroker, namespace: string): StorageBroker {
  const scope = (key: string): string => `${namespace}${NamespaceSeparator}${key}`;
  const subscribe = inner.subscribe?.bind(inner);

  return {
    read<T>(key: string): T | null {
      return inner.read<T>(scope(key));
    },

    write<T>(key: string, value: T): boolean {
      return inner.write(scope(key), value);
    },

    remove(key: string): boolean {
      return inner.remove(scope(key));
    },

    // Forwarded with the prefixed key, so a namespaced `localStorage` keeps its cross-tab sync.
    ...(subscribe !== undefined && {
      subscribe: (key: string, onChange: () => void): (() => void) => subscribe(scope(key), onChange),
    }),
  };
}
