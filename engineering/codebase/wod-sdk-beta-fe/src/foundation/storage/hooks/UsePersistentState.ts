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
import { localStorageBroker, type StorageBroker } from '../StorageBroker';

/** Defines the options that tune where and how `usePersistentState` persists. */
export interface PersistentStateOptions<T = unknown> {
  /** The persistence seam to read and write through; defaults to `localStorageBroker`. */
  readonly broker?: StorageBroker;

  /** Validates a stored value before it is adopted; a rejection or a throw reads as `initial`. Defaults to trust. */
  readonly decode?: PersistentDecoder<T>;
}

/** A setter that accepts a next value or an updater fn, mirroring the original's `useState` dispatch. */
export type SetPersistentState<T> = (next: T | ((previous: T) => T)) => void;

/** The persistent-state handle — a writable value plus the updater-accepting setter it delegates to. */
export interface PersistentState<T> {
  /** The live value; assigning it writes through, while a nested mutation does not persist. */
  readonly value: WritableComputedRef<T>;

  /** Sets the next value — or derives it from the previous one — and writes it through the broker. */
  readonly setValue: SetPersistentState<T>;
}

/**
 * State mirrored into a broker under `key`, hydrated on mount and synced across tabs.
 * @remarks The first render uses `initial`; a changed `key` re-hydrates.
 */
export function usePersistentState<T>(
  key: MaybeRefOrGetter<string>,
  initial: T,
  options?: PersistentStateOptions<T>,
): PersistentState<T> {
  const broker = options?.broker ?? localStorageBroker;
  const decode = options?.decode;

  // `initial` paints first on server and client, so hydration matches.
  const state = shallowRef(initial) as ShallowRef<T>;

  /* A value set before mount is newer than the stored one, which a refused write leaves unchanged. */
  let isSet = false;

  const setValue: SetPersistentState<T> = (next) => {
    const resolved = typeof next === 'function' ? (next as (previous: T) => T)(state.value) : (next as T);
    broker.write(toValue(key), resolved);
    state.value = resolved;
    isSet = true;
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
    if (!isSet) hydrate();
    follow();
  });
  // A key swap re-reads; adoption assigns `state` directly, so reading never writes back.
  watch(
    () => toValue(key),
    () => {
      hydrate();
      follow();
    },
    { flush: 'sync' },
  );

  // Registered at setup, since `onScopeDispose` binds to nothing inside `onMounted`.
  onScopeDispose(() => {
    mounted = false;
    follow();
  });

  return { value, setValue };
}
