import { computed, toValue, type ComputedRef, type MaybeRefOrGetter } from 'vue';

import { type StorageBroker } from '../StorageBroker';
import { usePersistentState } from './UsePersistentState';

/** The default cap on retained recents, applied when `maxItems` is omitted. */
const DefaultMaxItems = 24;

/** Defines the options that configure a recent-items list — identity, cap, and the persistence seam. */
export interface RecentItemsOptions<T> {
  /** Derives a stable de-duplication key for an item; re-pushing a matching item moves it to the front. */
  readonly identify: (item: T) => string;

  /** The maximum number of items retained, most-recent-first; defaults to 24. */
  readonly maxItems?: MaybeRefOrGetter<number>;

  /** The persistence seam the list stores through. Defaults to `localStorageBroker` via `usePersistentState`. */
  readonly broker?: StorageBroker;
}

/** Represents a most-recently-used list plus the operations that mutate it. */
export interface RecentItems<T> {
  /** The retained items, most-recent-first. */
  readonly recents: ComputedRef<ReadonlyArray<T>>;

  /** Records `item` as the most recent — de-duplicated by identity and capped at `maxItems`. */
  readonly push: (item: T) => void;

  /** Empties the list. */
  readonly clear: () => void;
}

/** Puts `item` first, removing its previous entry by `identify` and capping at `maxItems`. */
export function prependRecent<T>(
  items: ReadonlyArray<T>,
  item: T,
  identify: (item: T) => string,
  maxItems: number,
): ReadonlyArray<T> {
  const id = identify(item);
  const withoutDuplicate = items.filter((existing) => identify(existing) !== id);
  return [item, ...withoutDuplicate].slice(0, Math.max(0, maxItems));
}

/**
 * A persisted most-recently-used list under `key`, changed only through `push` and `clear`.
 * @remarks `maxItems` is 24 by default.
 */
export function useRecentItems<T>(key: MaybeRefOrGetter<string>, options: RecentItemsOptions<T>): RecentItems<T> {
  const { identify, maxItems = DefaultMaxItems, broker } = options;

  const state = usePersistentState<ReadonlyArray<T>>(key, [], { broker });

  const recents = computed<ReadonlyArray<T>>(() => state.value.value);

  const push = (item: T): void => {
    state.setValue((previous) => prependRecent(previous, item, identify, toValue(maxItems)));
  };

  const clear = (): void => state.setValue([]);

  return { recents, push, clear };
}
