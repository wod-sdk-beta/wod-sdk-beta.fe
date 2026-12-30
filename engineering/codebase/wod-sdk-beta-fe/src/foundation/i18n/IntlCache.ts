/** The most formatter instances kept. */
const CacheCapacity = 256;

/** The cached `Intl` instances, the least recently used first. */
const instances = new Map<string, unknown>();

/** Returns the cached instance of `key`, creating it and evicting the oldest past the capacity. */
export function memoIntl<T>(key: string, create: () => T): T {
  if (instances.has(key)) {
    const instance = instances.get(key) as T;
    instances.delete(key);
    instances.set(key, instance);
    return instance;
  }
  const instance = create();
  if (instances.size >= CacheCapacity) {
    const oldest = instances.keys().next().value;
    if (oldest !== undefined) instances.delete(oldest);
  }
  instances.set(key, instance);
  return instance;
}

/** Builds a cache key that ignores the order of the option members. */
export function intlOptionsKey(options: object | undefined): string {
  return options
    ? JSON.stringify(Object.fromEntries(Object.entries(options).sort(([left], [right]) => left.localeCompare(right))))
    : '';
}
