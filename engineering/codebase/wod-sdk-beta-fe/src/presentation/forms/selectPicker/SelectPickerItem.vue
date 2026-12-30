<script lang="ts">
import type { NativeElementAttributes } from '../NativeElementAttributes';

/** Defines props for one row of a select picker's panel. */
export interface SelectPickerItemProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The value a pick sets. */
  readonly value: unknown;

  /** The text of the row, and of the closed control once picked. */
  readonly label: string | number;

  /** The text a search and type-to-select match. Default the label. */
  readonly searchText?: string;

  /** Whether the row is listed but cannot be picked. Default `false`. */
  readonly isDisabled?: boolean;
}
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from 'vue';
import { useLocale } from '../../../foundation/i18n';
import ListboxPickerItem from '../listboxPicker/ListboxPickerItem.vue';
import { useOptionCollection } from '../OptionCollection';
import { OptionSearchExtensions } from '../OptionSearchExtensions';
import { useSelectContext } from './SelectPickerContext';

/** Renders one row to pick, hidden while it misses the panel's search. */
defineOptions({ name: 'SelectPickerItem', inheritAttrs: false });

const props = withDefaults(defineProps<SelectPickerItemProps>(), { isDisabled: false });

defineSlots<{
  /** The content of the row, richer than its `label`. */
  default?(): unknown;
}>();

/* `ctx` is a live-getter object: read fields off it, never destructure. */
const ctx = useSelectContext();
const locale = useLocale();

/* Inside a closed panel's collection the row only registers, so the closed control can label it. */
const isCollected = useOptionCollection();
const owner = Symbol('SelectPickerItem');

watch(
  () => ({ ...props }),
  (option) => ctx.registerItem(owner, option),
  { immediate: true },
);
onBeforeUnmount(() => ctx.unregisterItem(owner));

const isShown = computed(
  () =>
    !isCollected &&
    OptionSearchExtensions.matches(OptionSearchExtensions.textOf(props), ctx.query, locale.locale.value),
);
</script>

<template>
  <ListboxPickerItem
    v-if="isShown"
    v-bind="$attrs"
    :value="props.value"
    :search-text="props.searchText"
    :is-disabled="props.isDisabled"
  >
    <slot>{{ props.label }}</slot>
  </ListboxPickerItem>
</template>
