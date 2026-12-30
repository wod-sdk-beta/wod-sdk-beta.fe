<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for one command of a `CommandPaletteModal`. */
export interface CommandPaletteModalItemProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The item's value. */
  readonly value: string;

  /** The text the filter reads; pass it when the visible label differs from `value`. Default `value`. */
  readonly searchText?: string;

  /** Dims the item and takes it out of the keyboard's reach. Default `false`. */
  readonly isDisabled?: boolean;

  /** Closes the palette once the item is picked. Default `true`. */
  readonly canCloseOnSelect?: boolean;
}
</script>

<script setup lang="ts">
import { computed, onScopeDispose, useTemplateRef, watch } from 'vue';
import { dataAttr } from '../../../foundation/dom';
import { useId } from '../../../foundation/identifiers';
import { useRootAttrs } from '../../../foundation/styles';
import { ListboxPickerItemState, listboxItemVariants } from '../../forms/listboxPicker/ListboxPicker.variants';
import { useCommandPaletteContext } from './CommandPaletteModalContext';

/** Renders one command of the palette while the search keeps it. */
defineOptions({ name: 'CommandPaletteModalItem', inheritAttrs: false });

/** The item content. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<CommandPaletteModalItemProps>(), { isDisabled: false, canCloseOnSelect: true });

const emit = defineEmits<{
  /** Fires when the reader picks the item with Enter or a click. */
  select: [];
}>();

const context = useCommandPaletteContext();
const id = useId();
const el = useTemplateRef<HTMLDivElement>('el');

const searchText = computed(() => props.searchText ?? props.value);
const isShown = computed(() => context.isMatch(searchText.value));
const isActive = computed(() => context.activeId.value === id);
const state = computed(() => {
  if (props.isDisabled) return ListboxPickerItemState.Disabled;
  return isActive.value ? ListboxPickerItemState.Active : ListboxPickerItemState.Default;
});
const { classes, rest } = useRootAttrs(() => listboxItemVariants({ state: state.value }));

/** Registers the item, and again when what the palette reads of it changes. */
watch(
  [() => props.value, searchText, () => props.isDisabled],
  ([value, text, isDisabled]) => {
    context.registerItem({ id, value, searchText: text, isDisabled, select });
  },
  { immediate: true, flush: 'post' },
);
onScopeDispose(() => context.unregisterItem(id));

/** Reports the pick, then closes the palette unless the item keeps it open. */
function select(): void {
  emit('select');
  if (props.canCloseOnSelect) context.setOpen(false);
}

/** Picks the item once: not a disabled one, not for a click the caller prevented, nor on a palette that is closing. */
function handleClick(event: MouseEvent): void {
  if (!event.defaultPrevented && !props.isDisabled && context.open.value) select();
}

/** Highlights the item under the pointer. */
function handlePointerEnter(): void {
  if (!props.isDisabled) context.setActiveId(id);
}

defineExpose({ el });
</script>

<template>
  <div
    v-if="isShown"
    :id="id"
    ref="el"
    role="option"
    :aria-selected="isActive"
    :aria-disabled="props.isDisabled || undefined"
    :data-active="dataAttr(isActive)"
    v-bind="rest"
    :class="classes"
    @click="handleClick"
    @pointerenter="handlePointerEnter"
  >
    <slot />
  </div>
</template>
