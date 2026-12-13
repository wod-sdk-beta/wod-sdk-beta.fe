import {
  computed,
  onScopeDispose,
  shallowRef,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type ShallowRef,
  type WritableComputedRef,
} from 'vue';

import { onClientReady } from '../../dom';

import { decodeStored, type PersistentDecoder } from '../DecodeStored';
import { localStorageStorageBroker, type StorageBroker } from '../StorageBroker';

/** Defines the options that tune where and how `usePersistentState` persists. */
export interface PersistentStateOptions<T = unknown> {
  /** The persistence seam to read and write through; defaults to `localStorageStorageBroker`. */
  readonly broker?: StorageBroker;

  /** Validates a stored value before it is adopted; a rejection or a throw reads as `initial`. Defaults to trust. */
  readonly decode?: PersistentDecoder<T>;
}

/** A setter that accepts a next value or an updater fn, mirroring the original's `useState` dispatch. */
export type SetPersistentState<T> = (next: T | ((previous: T) => T)) => void;

/** The persistent-state handle — a writable value plus the updater-accepting setter it delegates to. */
export interface PersistentState<T> {
  /**
   * The live value. Writable: `value.value = next` runs the same write-through path as `setValue(next)`.
   * A writable computed rather than a plain ref, so persistence is driven by the assignment itself —
   * mutating a nested field in place does not persist, exactly as the original required a setter call.
   */
  readonly value: WritableComputedRef<T>;

  /** Sets the next value — or derives it from the previous one — and writes it through the broker. */
  readonly setValue: SetPersistentState<T>;
}

/**
 * Manages a piece of state mirrored into a `StorageBroker` under `key`. Hydrates from the broker on
 * mount (SSR-safe: the first render always uses `initial`, then a mount hook adopts any persisted value, so
 * server and client markup match), writes through on every set, and — when the broker can `subscribe`
 * (`localStorage`, also namespaced) — adopts writes from other tabs. A stored value `options.decode` rejects reads as
 * `initial`.
 *
 * Returns `{ value, setValue }` rather than a tuple: `value` is writable (`state.value = next`), and
 * `setValue` is kept because it additionally accepts an updater fn. `key` may be a ref or getter — changing
 * it re-hydrates from the new slot.
 */
export function usePersistentState<T>(
  key: MaybeRefOrGetter<string>,
  initial: T,
  options?: PersistentStateOptions<T>,
): PersistentState<T> {
  const broker = options?.broker ?? localStorageStorageBroker;
  const decode = options?.decode;

  // `initial` is the first-paint value on both server and client; a mount hook reconciles it with storage,
  // so hydration never diverges. Cast: `shallowRef`'s return type is a conditional over an unresolved `T`.
  const state = shallowRef(initial) as ShallowRef<T>;

  const setValue: SetPersistentState<T> = (next) => {
    const resolved = typeof next === 'function' ? (next as (previous: T) => T)(state.value) : (next as T);
    broker.write(toValue(key), resolved);
    state.value = resolved;
  };

  const value = computed<T>({
    get: () => state.value,
    set: setValue,
  });

  /** Adopts the persisted value for the current key: a hit wins, a miss or a rejected value reads as `initial`. */
  function hydrate(): void {
    const persisted = broker.read<unknown>(toValue(key));
    const decoded = persisted === null ? undefined : decodeStored(persisted, decode);
    // `null` is a value `decode` may return; only `undefined` is a rejection.
    state.value = decoded === undefined ? initial : decoded;
  }

  let mounted = false;
  let detachStorage: (() => void) | null = null;

  /** Follows the current key in other tabs; a broker without `subscribe`, or a tab not yet mounted, follows nothing. */
  function follow(): void {
    detachStorage?.();
    detachStorage = mounted ? (broker.subscribe?.(toValue(key), hydrate) ?? null) : null;
  }

  onClientReady(() => {
    mounted = true;
    hydrate();
    follow();
  });
  // A key swap re-reads from the new slot and follows it. Adoption assigns `state` directly, never through
  // `setValue`, so reading a value never writes it back.
  watch(
    () => toValue(key),
    () => {
      hydrate();
      follow();
    },
    { flush: 'sync' },
  );

  // Registered at setup level — `onScopeDispose` only binds to the component's effect scope while that scope
  // is current, which it is not inside `onMounted`.
  onScopeDispose(() => {
    mounted = false;
    follow();
  });

  return { value, setValue };
}
