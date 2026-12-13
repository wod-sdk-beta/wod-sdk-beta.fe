import { localStorageStorageBroker, type StorageBroker } from '../../storage';

/** Resolves the browser's `localStorage`, or null when unavailable: SSR, private mode, a throwing getter. */
function resolveLocalStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * The provider's default broker: the browser's `localStorage` holding the mode as a bare string (`dark`, not
 * `"dark"`), the format every earlier release stored and `colorModeScript` reads before first paint. Reads and writes
 * never throw. `subscribe` is the shared broker's: it reports another tab's write to the key.
 *
 * A `StorageBroker` is JSON by contract, so a broker handed to `ColorModeProvider` stores the mode as the JSON string
 * `"dark"`; only this default keeps the bare string.
 */
export const colorModeStorageBroker: StorageBroker = {
  read<T>(key: string): T | null {
    try {
      return (resolveLocalStorage()?.getItem(key) ?? null) as T | null;
    } catch {
      return null;
    }
  },

  write<T>(key: string, value: T): boolean {
    const store = resolveLocalStorage();
    if (store === null || typeof value !== 'string') return false;
    try {
      store.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  },

  remove(key: string): boolean {
    const store = resolveLocalStorage();
    if (store === null) return false;
    try {
      store.removeItem(key);
      return true;
    } catch {
      return false;
    }
  },

  subscribe(key: string, onChange: () => void): () => void {
    return localStorageStorageBroker.subscribe?.(key, onChange) ?? (() => undefined);
  },
};
