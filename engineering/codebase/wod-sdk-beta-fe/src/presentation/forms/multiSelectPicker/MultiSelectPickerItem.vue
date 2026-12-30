<script lang="ts">
import type { NativeElementAttributes } from '../NativeElementAttributes';

/** Defines props for one row of a multi-select picker's panel. */
export interface MultiSelectPickerItemProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The value a pick adds or removes. */
  readonly value: unknown;

  /** The text of the row, and of its tag once picked. Default the value. */
  readonly label?: string | number;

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
import type { PickerOption } from '../PickerOption';
import { useMultiSelectContext } from './MultiSelectPickerContext';

/** Renders one row to pick or drop, hidden while it misses the panel's search. */
defineOptions({ name: 'MultiSelectPickerItem', inheritAttrs: false });

const props = withDefaults(defineProps<MultiSelectPickerItemProps>(), { isDisabled: false });

defineSlots<{
  /** The content of the row, richer than its `label`. */
  default?(): unknown;
}>();

/* `ctx` is a live-getter object: read fields off it, never destructure. */
const ctx = useMultiSelectContext();
const locale = useLocale();

/* Inside a closed panel's collection the row only registers, so the tags can label it. */
const isCollected = useOptionCollection();
const owner = Symbol('MultiSelectPickerItem');

const option = computed<PickerOption>(() => ({ ...props, label: props.label ?? String(props.value) }));
watch(option, (next) => ctx.registerItem(owner, next), { immediate: true });
onBeforeUnmount(() => ctx.unregisterItem(owner));

const isShown = computed(
  () =>
    !isCollected &&
    OptionSearchExtensions.matches(OptionSearchExtensions.textOf(option.value), ctx.query, locale.locale.value),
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
    <slot>{{ option.label }}</slot>
  </ListboxPickerItem>
</template>
