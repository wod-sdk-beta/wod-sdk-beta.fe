<script lang="ts">
import type { NativeElementAttributes } from '../NativeElementAttributes';

/** Defines props for one row of a combobox picker's panel. */
export interface ComboboxPickerItemProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The value a pick sets. */
  readonly value: string | number;

  /** The text of the row, and of the box once picked. Default the value. */
  readonly label?: string | number;

  /** Whether the row is listed but cannot be picked. Default `false`. */
  readonly isDisabled?: boolean;
}
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, useTemplateRef, watch } from 'vue';
import { Check } from 'lucide-vue-next';
import { useId } from '../../../foundation/identifiers';
import { useRootAttrs } from '../../../foundation/styles';
import { listboxItemVariants, ListboxPickerItemState } from '../listboxPicker/ListboxPicker.variants';
import { useComboboxContext, type ComboboxPickerItemEntry } from './ComboboxPickerContext';

/** Renders one row to pick, with a tick while it is the picked one. */
defineOptions({ name: 'ComboboxPickerItem', inheritAttrs: false });

const props = withDefaults(defineProps<ComboboxPickerItemProps>(), { isDisabled: false });

defineSlots<{
  /** The content of the row, richer than its `label`. */
  default?(): unknown;
}>();

/* `ctx` is a live-getter object: read fields off it, never destructure. */
const ctx = useComboboxContext();

const id = useId('combobox-item');
const entry = computed<ComboboxPickerItemEntry>(() => ({
  id,
  value: props.value,
  label: props.label ?? props.value,
  isDisabled: props.isDisabled,
}));

watch(entry, (next) => ctx.registerItem(next), { immediate: true });
onBeforeUnmount(() => ctx.unregisterItem(id));

const isSelected = computed(() => ctx.value === props.value);
const isActive = computed(() => ctx.activeId === id);

const state = computed(() => {
  if (props.isDisabled) return ListboxPickerItemState.Disabled;
  if (isSelected.value) return ListboxPickerItemState.Selected;
  return isActive.value ? ListboxPickerItemState.Active : ListboxPickerItemState.Default;
});

const { classes, rest } = useRootAttrs(() => listboxItemVariants({ state: state.value }));

/** Picks the row; bound after the caller's own handler, whose prevented event it leaves alone. */
function onClick(event: MouseEvent): void {
  if (!event.defaultPrevented) ctx.select(entry.value);
}

function onPointerenter(): void {
  if (!props.isDisabled) ctx.setActiveId(id);
}

const root = useTemplateRef<HTMLDivElement>('root');

/** The rendered row. */
defineExpose({ el: root });
</script>

<template>
  <div
    ref="root"
    :id="id"
    role="option"
    :aria-selected="isSelected"
    :aria-disabled="props.isDisabled || undefined"
    :data-active="isActive ? '' : undefined"
    :data-selected="isSelected ? '' : undefined"
    :class="classes"
    v-bind="rest"
    @click="onClick"
    @pointerenter="onPointerenter"
  >
    <span class="min-w-0 flex-1"
      ><slot>{{ entry.label }}</slot></span
    >
    <Check v-if="isSelected" class="size-4 shrink-0 opacity-80" />
  </div>
</template>
