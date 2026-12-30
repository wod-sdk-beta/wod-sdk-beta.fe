// One persisted ref, created at module scope and shared by every reader, decoded before it is adopted.

import { customRef, getCurrentScope, onScopeDispose, type Ref } from 'vue';

import { decodeStored, type PersistentDecoder } from './DecodeStored';
import { localStorageBroker, type StorageBroker } from './StorageBroker';

/** Tunes where a persistent ref stores and what it accepts back. */
export interface PersistentRefOptions<T> {
  /** Validates a stored value before it is adopted; a rejection or a throw reads as `initial`. Defaults to trust. */
  readonly decode?: PersistentDecoder<T>;

  /** The persistence seam to read and write through; defaults to `localStorageBroker`. */
  readonly broker?: StorageBroker;

  /** Whether another tab's write under the same key is adopted; defaults to true. Needs a broker with `subscribe`. */
  readonly syncTabs?: boolean;
}

/**
 * Creates a shared ref mirrored into a broker under `key`, adopting other tabs' writes.
 * @remarks Replace arrays and objects rather than mutating them; in an effect scope the listener ends with it.
 */
export function createPersistentRef<T>(key: string, initial: T, options: PersistentRefOptions<T> = {}): Ref<T> {
  const { decode, broker = localStorageBroker, syncTabs = true } = options;

  /** The stored value, decoded; `initial` for a miss, a rejection or a throwing decoder. */
  function readStored(): T {
    const stored = broker.read<unknown>(key);
    if (stored === null) return initial;
    const decoded = decodeStored(stored, decode);
    // `null` is a value `decode` may return; only `undefined` is a rejection.
    return decoded === undefined ? initial : decoded;
  }

  let current = readStored();
  let notify = (): void => undefined;

  const value = customRef<T>((track, trigger) => {
    notify = trigger;
    return {
      get() {
        track();
        return current;
      },
      set(next) {
        if (Object.is(next, current)) return;
        current = next;
        broker.write(key, next);
        trigger();
      },
    };
  });

  if (syncTabs && broker.subscribe !== undefined) {
    // Adoption assigns `current` directly, never through the setter, so another tab's write is never echoed back.
    const unsubscribe = broker.subscribe(key, () => {
      const next = readStored();
      if (Object.is(next, current)) return;
      current = next;
      notify();
    });

    if (getCurrentScope()) onScopeDispose(unsubscribe);
  }

  return value;
}
