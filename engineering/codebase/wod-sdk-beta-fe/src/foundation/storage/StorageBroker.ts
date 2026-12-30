// The persistence seam of the storage hooks; every method is failure-tolerant and never throws.

/** Defines a JSON key/value persistence seam the storage hooks read and write through. */
export interface StorageBroker {
  /** Reads and parses the value stored under `key`, or null when absent or unreadable. */
  read<T>(key: string): T | null;

  /** Serializes and writes `value`; reports false when storage or serialization is unavailable. */
  write<T>(key: string, value: T): boolean;

  /** Removes any value stored under `key`; reports false when storage is unavailable. */
  remove(key: string): boolean;

  /** Reports another document's change of `key` and returns the unsubscribe; optional. */
  subscribe?(key: string, onChange: () => void): () => void;
}

/** Defines how a Web Storage broker turns a value into the stored string and back. */
interface StorageCodec {
  /** `undefined` refuses the write. */
  encode(value: unknown): string | undefined;
  decode(raw: string): unknown;
}

/** @internal */
const JsonCodec: StorageCodec = { encode: (value) => JSON.stringify(value), decode: (raw) => JSON.parse(raw) };

/** @internal */
const TextCodec: StorageCodec = {
  encode: (value) => (typeof value === 'string' ? value : undefined),
  decode: (raw) => raw,
};

/** Defines a Web Storage area by its `window` property. */
const WebStorageArea = {
  /** Refers to the store that outlives the tab. */
  Local: 'localStorage',
  /** Refers to the store that ends with the tab. */
  Session: 'sessionStorage',
} as const;

type WebStorageArea = (typeof WebStorageArea)[keyof typeof WebStorageArea];

/** Resolves the ambient storage `area`, or null when unavailable — SSR, private mode, security exception. */
function resolveWebStorage(area: WebStorageArea): Storage | null {
  // Guards SSR, and a storage getter that throws, as in private mode or a sandboxed iframe.
  if (typeof window === 'undefined') return null;

  try {
    return window[area] ?? null;
  } catch {
    return null;
  }
}

/** Builds a broker over one Web Storage area, resolved per call and never cached: a blocked store is a miss. */
function webStorageBroker(area: WebStorageArea, shared: boolean, codec: StorageCodec = JsonCodec): StorageBroker {
  return {
    read<T>(key: string): T | null {
      const store = resolveWebStorage(area);
      if (store === null) return null;

      try {
        const raw = store.getItem(key);
        return raw === null ? null : (codec.decode(raw) as T);
      } catch {
        return null;
      }
    },

    write<T>(key: string, value: T): boolean {
      const store = resolveWebStorage(area);
      if (store === null) return false;

      try {
        const serialized = codec.encode(value);
        if (serialized === undefined) return false;
        store.setItem(key, serialized);
        return true;
      } catch {
        return false;
      }
    },

    remove(key: string): boolean {
      const store = resolveWebStorage(area);
      if (store === null) return false;

      try {
        store.removeItem(key);
        return true;
      } catch {
        return false;
      }
    },

    // Only the area shared between tabs reports outside writes; a tab-scoped area has nobody else to hear from.
    ...(shared && {
      subscribe(key: string, onChange: () => void): () => void {
        if (typeof window === 'undefined') return () => undefined;

        // `key === null` is `clear()`; a different `storageArea` is the other Web Storage area.
        const listener = (event: StorageEvent): void => {
          if (event.storageArea !== null && event.storageArea !== resolveWebStorage(area)) return;
          if (event.key !== null && event.key !== key) return;
          onChange();
        };

        window.addEventListener('storage', listener);
        return () => window.removeEventListener('storage', listener);
      },
    }),
  };
}

/** Persists to `localStorage` as JSON and reports other tabs' writes. */
export const localStorageBroker: StorageBroker = webStorageBroker(WebStorageArea.Local, true);

/** The {@link localStorageBroker} contract over `sessionStorage`, which no other tab shares. */
export const sessionStorageBroker: StorageBroker = webStorageBroker(WebStorageArea.Session, false);

/** {@link localStorageBroker} without the JSON: a string is stored bare, and a write of anything else is refused. */
export const textStorageBroker: StorageBroker = webStorageBroker(WebStorageArea.Local, true, TextCodec);

/** Builds an isolated in-memory `StorageBroker` backed by a `Map` — the test double: no cross-tab sync, no DOM. */
export function memoryBroker(): StorageBroker {
  const store = new Map<string, string>();

  return {
    read<T>(key: string): T | null {
      const raw = store.get(key);
      if (raw === undefined) return null;

      try {
        return JSON.parse(raw) as T;
      } catch {
        return null;
      }
    },

    write<T>(key: string, value: T): boolean {
      try {
        const serialized = JSON.stringify(value);
        if (serialized === undefined) return false;
        store.set(key, serialized);
        return true;
      } catch {
        return false;
      }
    },

    remove(key: string): boolean {
      store.delete(key);
      return true;
    },
  };
}
