<script lang="ts">
import type { NativeListItemAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for one board card. */
export interface KanbanCardProps extends /* @vue-ignore */ NativeListItemAttributes {
  /** The card's identity in `move` requests. */
  readonly itemKey: string;

  /** The card's position in its column — the `v-for` index. */
  readonly index: number;

  /** The short name used in move announcements. Default the card's text. */
  readonly label?: string;

  /** Keeps the card in place — no drag, no keyboard move. */
  readonly isLocked?: boolean;
}
</script>

<script setup lang="ts">
import { computed, inject, onBeforeUnmount } from 'vue';
import { dataAttr, isRightToLeft, Key, KeyExtensions } from '../../../foundation/dom';
import { FocusRing, useRootAttrs } from '../../../foundation/styles';
import { KanbanColumnKey, KanbanDirection, useKanbanBoardContext } from './KanbanBoardContext';

/** Renders one card of a `KanbanColumn`, draggable and movable with Alt and the arrow keys. */
defineOptions({ name: 'KanbanCard', inheritAttrs: false });

defineSlots<{
  /** The card's content. */
  default(): unknown;
}>();

const props = withDefaults(defineProps<KanbanCardProps>(), { label: undefined, isLocked: false });

const board = useKanbanBoardContext();
const column = inject(KanbanColumnKey, null);

const columnKey = computed(() => column?.columnKey ?? '');
const isDragging = computed(() => board.dragging?.itemKey === props.itemKey);
const isBeforeTarget = computed(
  () =>
    board.dragging !== null &&
    board.dropTarget?.columnKey === columnKey.value &&
    !board.dropTarget.isEnd &&
    board.dropTarget.index === props.index,
);

const { classes, rest } = useRootAttrs(() => [
  'relative rounded-md border border-border bg-background p-3 text-sm shadow-xs transition-opacity',
  FocusRing.Ring,
  props.isLocked ? 'cursor-default' : 'cursor-grab active:cursor-grabbing',
  isDragging.value && 'opacity-50',
]);

/* A removed card gets no `dragend`, which would leave the board in its dragging state. */
onBeforeUnmount(() => {
  if (isDragging.value) board.endDrag();
});

function onDragStart(event: DragEvent): void {
  if (props.isLocked) {
    event.preventDefault();
    return;
  }
  event.stopPropagation();
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', props.itemKey);
  }
  board.startDrag({ itemKey: props.itemKey, columnKey: columnKey.value, index: props.index });
}

/** Over a card: the dragged card lands before it, or after it past its middle. */
function onDragOver(event: DragEvent): void {
  if (!board.dragging) return;
  event.preventDefault();
  event.stopPropagation();
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
  const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
  const isAfter = event.clientY > box.top + box.height / 2;
  board.setDropTarget({ columnKey: columnKey.value, index: props.index + (isAfter ? 1 : 0), isEnd: false });
}

function onDrop(event: DragEvent): void {
  if (!board.dragging) return;
  event.preventDefault();
  event.stopPropagation();
  board.drop();
}

function onKeydown(event: KeyboardEvent): void {
  if (!event.altKey || props.isLocked) return;
  const { next, previous } = KeyExtensions.inlineKeys(isRightToLeft(event.currentTarget as Element));
  const directions: Readonly<Partial<Record<string, KanbanDirection>>> = {
    [Key.ArrowUp]: KanbanDirection.Up,
    [Key.ArrowDown]: KanbanDirection.Down,
    [previous]: KanbanDirection.Previous,
    [next]: KanbanDirection.Next,
  };
  const direction = directions[event.key];
  if (!direction) return;
  event.preventDefault();
  board.moveByKeyboard({ itemKey: props.itemKey, columnKey: columnKey.value, index: props.index }, direction);
}
</script>

<template>
  <li
    v-bind="rest"
    tabindex="0"
    :draggable="!props.isLocked"
    :aria-describedby="props.isLocked ? undefined : board.hintId"
    :data-item-key="props.itemKey"
    :data-label="props.label"
    :data-dragging="dataAttr(isDragging)"
    :class="classes"
    @dragstart="onDragStart"
    @dragover="onDragOver"
    @drop="onDrop"
    @dragend="board.endDrag"
    @keydown="onKeydown"
  >
    <span
      v-if="isBeforeTarget"
      class="pointer-events-none absolute inset-x-0 -top-1.5 h-0.5 rounded-full bg-primary"
      aria-hidden="true"
      data-drop-indicator
    />
    <slot />
  </li>
</template>
