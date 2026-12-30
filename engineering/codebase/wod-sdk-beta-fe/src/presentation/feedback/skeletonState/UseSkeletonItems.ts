import { computed, toValue, type ComputedRef, type MaybeRefOrGetter } from 'vue';

/** @internal The placeholder rows a first load draws when no count is given. */
const DefaultSkeletonItems = 3;

/** The loaded items, or `count` `undefined` stand-ins before any load; a loaded empty list stays empty. */
export function useSkeletonItems<T>(
  source: MaybeRefOrGetter<ReadonlyArray<T> | null | undefined>,
  count: MaybeRefOrGetter<number> = DefaultSkeletonItems,
): ComputedRef<ReadonlyArray<T | undefined>> {
  return computed(() => {
    const items = toValue(source);
    if (items) return items;
    return Array.from({ length: Math.max(0, Math.floor(toValue(count)) || 0) }, () => undefined);
  });
}
