import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  localStorageBroker,
  memoryBroker,
  namespacedBroker,
  sessionStorageBroker,
  useRecentItems,
} from '@src/foundation/storage';

/*
 * Smoke depth, `unit` project (node — no `localStorage`). Two contracts:
 * a broker round-trips JSON and answers `null` rather than throwing on a miss; and the namespaced
 * wrapper actually prefixes.
 *
 * The node environment is load-bearing for the `localStorageBroker` case: with no
 * ambient `Storage`, a broker that forgot its SSR guard would throw on the first read, which is
 * exactly the shape that takes down a server render.
 */

describe('memoryBroker', () => {
  it('round-trips a value and answers null for a key it never held', () => {
    const broker = memoryBroker();
    expect(broker.write('user', { id: 7, name: 'ada' })).toBe(true);

    expect(broker.read<{ id: number; name: string }>('user')).toEqual({ id: 7, name: 'ada' });
    expect(broker.read('absent')).toBeNull();
  });

  it('forgets a removed key', () => {
    const broker = memoryBroker();
    broker.write('k', 1);
    expect(broker.remove('k')).toBe(true);
    expect(broker.read('k')).toBeNull();
  });

  it('keeps two brokers independent', () => {
    const first = memoryBroker();
    const second = memoryBroker();
    first.write('k', 1);
    expect(second.read('k')).toBeNull();
  });

  it('reports serialization failure without throwing', () => {
    const broker = memoryBroker();
    const circular: { self?: unknown } = {};
    circular.self = circular;
    expect(broker.write('circular', circular)).toBe(false);
    expect(broker.read('circular')).toBeNull();
  });
});

describe('localStorageBroker', () => {
  /* The SSR guard. Without it every read here throws, and so does every server render. */
  it('degrades to a no-op when no ambient Storage exists', () => {
    expect(localStorageBroker.write('k', 1)).toBe(false);
    expect(localStorageBroker.read('k')).toBeNull();
    expect(localStorageBroker.remove('k')).toBe(false);
  });
});

/** A `Storage` over a `Map`; `failWrites` makes `setItem` throw the way a full quota does. */
function fakeStorage(options: { failWrites?: boolean } = {}): Storage {
  const values = new Map<string, string>();
  return {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    key: (index) => [...values.keys()][index] ?? null,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      if (options.failWrites) throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
      values.set(key, String(value));
    },
    removeItem: (key) => {
      values.delete(key);
    },
  };
}

describe('sessionStorageBroker', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /* The SSR guard, as for the local broker. */
  it('degrades to a no-op when no ambient Storage exists', () => {
    expect(sessionStorageBroker.write('k', 1)).toBe(false);
    expect(sessionStorageBroker.read('k')).toBeNull();
    expect(sessionStorageBroker.remove('k')).toBe(false);
  });

  it("round-trips JSON through the tab's sessionStorage and never touches localStorage", () => {
    const session = fakeStorage();
    const local = fakeStorage();
    vi.stubGlobal('window', { sessionStorage: session, localStorage: local });

    expect(sessionStorageBroker.write('draft', { step: 2, tags: ['a'] })).toBe(true);
    expect(session.getItem('draft')).toBe('{"step":2,"tags":["a"]}');
    expect(local.length).toBe(0);
    expect(localStorageBroker.read('draft')).toBeNull();
    expect(sessionStorageBroker.read<{ step: number }>('draft')).toEqual({ step: 2, tags: ['a'] });

    expect(sessionStorageBroker.remove('draft')).toBe(true);
    expect(sessionStorageBroker.read('draft')).toBeNull();
  });

  it('reads a malformed value as a miss and refuses a value JSON cannot carry', () => {
    const session = fakeStorage();
    vi.stubGlobal('window', { sessionStorage: session });
    session.setItem('raw', 'not json');
    const circular: { self?: unknown } = {};
    circular.self = circular;

    expect(sessionStorageBroker.read('raw')).toBeNull();
    expect(sessionStorageBroker.write('fn', () => 1)).toBe(false);
    expect(sessionStorageBroker.write('circular', circular)).toBe(false);
  });

  it('swallows a full quota instead of throwing', () => {
    vi.stubGlobal('window', { sessionStorage: fakeStorage({ failWrites: true }) });
    expect(sessionStorageBroker.write('k', 'big')).toBe(false);
  });

  /* Safari private mode, a sandboxed iframe and blocked site data throw from the getter itself. */
  it('treats a storage getter that throws as no storage', () => {
    vi.stubGlobal('window', {
      get sessionStorage(): Storage {
        throw new DOMException('Access is denied for this document.', 'SecurityError');
      },
    });
    expect(sessionStorageBroker.read('k')).toBeNull();
    expect(sessionStorageBroker.write('k', 1)).toBe(false);
    expect(sessionStorageBroker.remove('k')).toBe(false);
  });

  it('resolves the store per call, so storage granted later is used', () => {
    expect(sessionStorageBroker.write('k', 1)).toBe(false);
    vi.stubGlobal('window', { sessionStorage: fakeStorage() });
    expect(sessionStorageBroker.write('k', 1)).toBe(true);
    expect(sessionStorageBroker.read('k')).toBe(1);
  });
});

describe('namespacedBroker', () => {
  it('writes under the prefixed key, so two namespaces cannot collide', () => {
    const inner = memoryBroker();
    const alpha = namespacedBroker(inner, 'alpha');
    const beta = namespacedBroker(inner, 'beta');

    expect(alpha.write('token', 'a')).toBe(true);
    expect(beta.write('token', 'b')).toBe(true);

    expect(alpha.read('token')).toBe('a');
    expect(beta.read('token')).toBe('b');
    // The raw key is untouched — proof the prefix reached the inner broker.
    expect(inner.read('token')).toBeNull();
    expect(alpha.remove('token')).toBe(true);
    expect(alpha.read('token')).toBeNull();
  });
});

describe('useRecentItems', () => {
  it('keeps the newest `maxItems` entries, each identity once', () => {
    const list = useRecentItems<string>('recents', {
      identify: (item) => item,
      maxItems: 2,
      broker: memoryBroker(),
    });
    for (const item of ['a', 'b', 'a', 'c']) list.push(item);
    expect(list.recents.value).toEqual(['c', 'a']);
  });
});
