<script lang="ts">
import type { NativeElementAttributes } from '../NativeElementAttributes';

/** Defines props for a list the reader reorders; every other attribute goes to the root. */
export interface SortableGroupProps extends /* @vue-ignore */ NativeElementAttributes {
  /** Disables the handles and the move buttons. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the items in their order. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;
}
</script>

<script setup lang="ts">
import { computed, onBeforeUpdate, onMounted, onUpdated, provide, ref, useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { useFieldLocks } from '../UseFieldWiring';
import { SortableGroupKey, type SortableGroupContextValue } from './SortableGroupContext';

/** Renders a list the reader reorders by dragging a handle, by the handle's arrow keys or by move buttons. */
/* A row drags only while its handle is pressed, so the controls inside it stay usable. */
defineOptions({ name: 'SortableGroup', inheritAttrs: false });

const props = withDefaults(defineProps<SortableGroupProps>(), { isDisabled: undefined, isReadOnly: undefined });

const emit = defineEmits<{
  /** Fires when the reader moves an item; the owner puts the item at `from` to `to`. */
  reorder: [from: number, to: number];
}>();

defineSlots<{
  /** The `SortableGroupItem` rows. */
  default(): unknown;
}>();

const el = useTemplateRef<HTMLDivElement>('el');
const locks = useFieldLocks(props);
const { classes, rest } = useRootAttrs(() => 'flex flex-col');

const isLocked = computed(() => locks.isDisabled || locks.isReadOnly);

const count = ref(0);
const dragIndex = ref<number | null>(null);
const overIndex = ref<number | null>(null);

/** The control of an item that holds the focus while the list updates. */
let focused: HTMLElement | null = null;

onMounted(countItems);
onBeforeUpdate(() => {
  const active = el.value?.ownerDocument.activeElement as HTMLElement | null | undefined;
  focused = active && el.value?.contains(active) ? active : null;
});
onUpdated(() => {
  countItems();
  keepFocus();
});

/** Returns the focus an item loses by its move; a button the move disabled hands it to the item's first other one. */
function keepFocus(): void {
  if (!focused?.isConnected) return;
  const isDisabled = (node: HTMLElement): boolean => (node as Partial<HTMLButtonElement>).disabled ?? false;
  const buttons = focused.closest('[data-sortable-item]')?.querySelectorAll('button') ?? [];
  const target = isDisabled(focused) ? [...buttons].find((button) => !isDisabled(button)) : focused;
  if (target && target !== target.ownerDocument.activeElement) target.focus();
}

/** Counts the items of this list, without those of a list inside one. */
function countItems(): void {
  const root = el.value;
  const items = root ? [...root.querySelectorAll('[data-sortable-item]')] : [];
  count.value = items.filter((item) => item.closest('[data-sortable-root]') === root).length;
}

function begin(index: number): void {
  dragIndex.value = index;
}

function hover(index: number): void {
  overIndex.value = index;
}

function end(isDropped = false): void {
  const from = dragIndex.value;
  const to = overIndex.value;
  dragIndex.value = null;
  overIndex.value = null;
  if (isDropped && from !== null && to !== null) move(from, to);
}

function move(from: number, to: number): void {
  const isPlace = (index: number): boolean => Number.isInteger(index) && index >= 0 && index < count.value;
  if (!isLocked.value && from !== to && isPlace(from) && isPlace(to)) emit('reorder', from, to);
}

provide<SortableGroupContextValue>(SortableGroupKey, {
  get count() {
    return count.value;
  },
  get isLocked() {
    return isLocked.value;
  },
  get dragIndex() {
    return dragIndex.value;
  },
  get overIndex() {
    return overIndex.value;
  },
  begin,
  hover,
  end,
  move,
});

/** The rendered root. */
defineExpose({ el });
</script>

<template>
  <div ref="el" data-sortable-root v-bind="rest" :class="classes"><slot /></div>
</template>
