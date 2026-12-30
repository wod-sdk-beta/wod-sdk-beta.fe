<script lang="ts">
import type { NativeElementAttributes } from '../NativeElementAttributes';

/** Defines props for one item of a sortable list. */
export interface SortableGroupItemProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The item's place in the list, from zero. */
  readonly index: number;
}
</script>

<script setup lang="ts">
import { computed, provide, ref, useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { SortableGroupItemKey, useSortableRoot, type SortableGroupItemContextValue } from './SortableGroupContext';

/** Renders one item of a sortable list, draggable only while its handle is pressed. */
defineOptions({ name: 'SortableGroupItem', inheritAttrs: false });

const props = defineProps<SortableGroupItemProps>();

defineSlots<{
  /** The item's content, with its `SortableGroupHandle`. */
  default(): unknown;
}>();

const root = useSortableRoot();
const el = useTemplateRef<HTMLDivElement>('el');

const isArmed = ref(false);
const isDragging = computed(() => root.dragIndex === props.index);
const isOver = computed(() => root.dragIndex !== null && !isDragging.value && root.overIndex === props.index);

const { classes, rest } = useRootAttrs(() => ['transition-opacity', isDragging.value && 'opacity-50']);

function arm(): void {
  isArmed.value = !root.isLocked;
}

function disarm(): void {
  isArmed.value = false;
}

function onDragStart(event: DragEvent): void {
  if (!isArmed.value || event.defaultPrevented) return;
  // A drag of an item in a list inside this one bubbles here too.
  if ((event.target as Element).closest('[data-sortable-item]') !== el.value) return;
  event.stopPropagation();
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  root.begin(props.index);
}

function onDragEnter(): void {
  if (root.dragIndex !== null) root.hover(props.index);
}

function onDragOver(event: DragEvent): void {
  if (root.dragIndex !== null) event.preventDefault();
}

function onDrop(event: DragEvent): void {
  if (root.dragIndex === null) return;
  event.preventDefault();
  event.stopPropagation();
  root.hover(props.index);
  root.end(true);
  disarm();
}

function onDragEnd(event: DragEvent): void {
  event.stopPropagation();
  root.end();
  disarm();
}

provide<SortableGroupItemContextValue>(SortableGroupItemKey, {
  get index() {
    return props.index;
  },
  arm,
  disarm,
});

/** The rendered item. */
defineExpose({ el });
</script>

<template>
  <div
    ref="el"
    data-sortable-item
    :draggable="isArmed"
    :data-dragging="isDragging || undefined"
    :data-over="isOver || undefined"
    v-bind="rest"
    :class="classes"
    @dragstart="onDragStart"
    @dragenter.stop="onDragEnter"
    @dragover="onDragOver"
    @drop="onDrop"
    @dragend="onDragEnd"
  >
    <slot />
  </div>
</template>
