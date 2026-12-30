import { computed, shallowRef, toValue, triggerRef, watch, type ComputedRef, type MaybeRefOrGetter } from 'vue';
import { Equality, type EqualityComparer } from '../../foundation/collections';
import type { PickerOption } from './PickerOption';
import { PickerOptionExtensions } from './PickerOptionExtensions';

/** Defines where a picker's options come from. */
export interface OptionRegistrySource {
  /** The options the caller lists; none while its slot mounts the rows. */
  readonly options: MaybeRefOrGetter<ReadonlyArray<PickerOption> | undefined>;

  /** Compares two values. Default `Equality.strictEquals`. */
  readonly isEqual?: () => EqualityComparer<unknown> | undefined;
}

/** Defines the options a picker knows: the listed ones, and the ones its mounted rows register. */
export interface OptionRegistry {
  /** The listed options in their order, each replaced by the mounted row of its value, then the other rows. */
  readonly items: ComputedRef<ReadonlyArray<PickerOption>>;

  /** Registers or replaces the option of one mounted row; `owner` is the row instance. */
  readonly registerItem: (owner: symbol, option: PickerOption) => void;

  readonly unregisterItem: (owner: symbol) => void;

  /** Returns the label of a value, also of one whose row has unmounted; `undefined` for one never seen. */
  readonly labelOf: (value: unknown) => string | number | undefined;

  /** Reports whether the listed options name a value. */
  readonly isListed: (value: unknown) => boolean;
}

/** Joins a picker's listed options with the ones its rows register, and remembers every label it saw. */
export function useOptionRegistry(source: OptionRegistrySource): OptionRegistry {
  const isEqual = computed(() => PickerOptionExtensions.comparerOf(source.isEqual?.()));
  const listed = computed(() => toValue(source.options) ?? []);

  /* Keyed by row instance: a closed panel's off-document rows and the panel's own overlap while it opens or closes. */
  const mounted = shallowRef(new Map<symbol, PickerOption>());

  const seenLabels = new Map<unknown, string | number>();

  /** The equal value a label is already kept under, else the value itself. */
  function seenKey(value: unknown): unknown {
    if (isEqual.value === Equality.strictEquals || seenLabels.has(value)) return value;
    for (const seen of seenLabels.keys()) if (isEqual.value(seen, value)) return seen;
    return value;
  }

  watch(
    listed,
    (options) => {
      for (const option of options) seenLabels.set(seenKey(option.value), option.label);
    },
    { immediate: true },
  );

  const items = computed<ReadonlyArray<PickerOption>>(() => {
    const rows = [...mounted.value.values()];
    if (rows.length === 0) return listed.value;
    const isSame = isEqual.value;
    const merged = listed.value.map((option) => rows.find((row) => isSame(row.value, option.value)) ?? option);
    for (const row of rows) if (!merged.some((option) => isSame(option.value, row.value))) merged.push(row);
    return merged;
  });

  /** Whether a row registers what it already did: a fresh equal object each render is no change. */
  const isSameOption = (left: PickerOption, right: PickerOption): boolean =>
    isEqual.value(left.value, right.value) &&
    left.label === right.label &&
    left.searchText === right.searchText &&
    Boolean(left.isDisabled) === Boolean(right.isDisabled);

  const find = (options: ReadonlyArray<PickerOption>, value: unknown): PickerOption | undefined =>
    options.find((option) => isEqual.value(option.value, value));

  return {
    items,
    registerItem(owner, option) {
      const known = mounted.value.get(owner);
      if (known && isSameOption(known, option)) return;
      seenLabels.set(seenKey(option.value), option.label);
      mounted.value.set(owner, option);
      triggerRef(mounted);
    },
    unregisterItem(owner) {
      if (mounted.value.delete(owner)) triggerRef(mounted);
    },
    labelOf: (value) => find(items.value, value)?.label ?? seenLabels.get(seenKey(value)),
    isListed: (value) => find(listed.value, value) !== undefined,
  };
}
