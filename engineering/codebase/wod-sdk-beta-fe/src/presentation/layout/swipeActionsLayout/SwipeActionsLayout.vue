<script lang="ts">
import { Align, type InlineSide } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `SwipeActionsLayout`. */
export interface SwipeActionsLayoutProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The drag distance in px past which the row snaps open. Default 60. */
  readonly threshold?: number;

  /** The width of one action in px, which sets how far a side opens. Default 72. */
  readonly actionWidth?: number;

  /** Whether the drag is off; a focused action still slides into view. Default `false`. */
  readonly isDisabled?: boolean;
}

/** @internal The side whose actions are open, or none. */
type OpenSide = InlineSide | null;

/** @internal The pointer travel in px past which a press counts as a drag, not a tap. */
const DragSlop = 6;

/** @internal The button of a primary press: the left mouse button, a finger or a pen tip. */
const PrimaryButton = 0;
</script>

<script setup lang="ts">
import { Comment, Fragment, Text as TextVNode, computed, ref, useSlots, useTemplateRef, type VNode } from 'vue';
import { isRightToLeft, Key, useHasSlot } from '../../../foundation/dom';
import { NumberExtensions } from '../../../foundation/numbers/NumberExtensions';
import { useRootAttrs } from '../../../foundation/styles';

/** Renders a row that drags sideways to reveal its action slots, by touch or mouse; a tap closes it. */
defineOptions({ name: 'SwipeActionsLayout', inheritAttrs: false });

defineSlots<{
  /** The row body. */
  default(): unknown;
  /** The actions at the start side, revealed by dragging toward the end. One element per action. */
  start?(): unknown;
  /** The actions at the end side, revealed by dragging toward the start. One element per action. */
  end?(): unknown;
}>();

const props = withDefaults(defineProps<SwipeActionsLayoutProps>(), {
  threshold: 60,
  actionWidth: 72,
  isDisabled: false,
});

const slots = useSlots();
const { classes, rest } = useRootAttrs(() => 'relative overflow-hidden bg-card text-card-foreground');
const el = useTemplateRef<HTMLDivElement>('el');

/** Counts the actions a side renders: fragments flattened, comments and blank text left out. */
function countNodes(nodes: ReadonlyArray<VNode> | undefined): number {
  if (!nodes) return 0;
  let count = 0;
  for (const node of nodes) {
    if (node.type === Fragment) {
      count += countNodes(Array.isArray(node.children) ? (node.children as Array<VNode>) : undefined);
      continue;
    }
    if (node.type === Comment) continue;
    if (node.type === TextVNode && typeof node.children === 'string' && !node.children.trim()) {
      continue;
    }
    count += 1;
  }
  return count;
}

const hasStart = useHasSlot('start');
const hasEnd = useHasSlot('end');

/* A side that shows is first read during render, which keeps its slot call tracked and free of warnings. */
const startMax = computed(() => (hasStart.value ? countNodes(slots.start?.()) * props.actionWidth : 0));
const endMax = computed(() => (hasEnd.value ? countNodes(slots.end?.()) * props.actionWidth : 0));

/** Reactive: the content transition keys off it. */
const isDragging = ref(false);
/** How far the row has moved toward its end side; positive shows the start actions. */
const offset = ref(0);
/** `-1` in a right-to-left row, where the way to the end side runs against the screen's `x`. */
const direction = ref(1);
const openSide = ref<OpenSide>(null);

/* Mutable non-render values. */
let press: { readonly pointerId: number; readonly x: number; readonly offset: number } | null = null;
let suppressClick = false;

/** Reads which way the row runs, before it moves. */
function readDirection(): void {
  direction.value = isRightToLeft(el.value) ? -1 : 1;
}

function onPointerDown(e: PointerEvent): void {
  if (props.isDisabled || press || e.button !== PrimaryButton) return;
  readDirection();
  press = { pointerId: e.pointerId, x: e.clientX, offset: offset.value };
  suppressClick = false;
}

function onPointerMove(e: PointerEvent): void {
  if (props.isDisabled || e.pointerId !== press?.pointerId) return;
  const travel = (e.clientX - press.x) * direction.value;
  if (!isDragging.value) {
    if (Math.abs(travel) <= DragSlop) return;
    /* Captured only now: a captured press would take the click from the control it lands on. */
    (e.currentTarget as HTMLDivElement).setPointerCapture?.(e.pointerId);
    isDragging.value = true;
    suppressClick = true;
  }
  offset.value = NumberExtensions.clamp(press.offset + travel, -endMax.value, startMax.value);
}

/** Ends the press where the pointer lifts, leaves the row before a drag, or is taken away. */
function onPointerEnd(e: PointerEvent): void {
  if (e.pointerId !== press?.pointerId) return;
  press = null;
  if (!isDragging.value) return;
  isDragging.value = false;
  if (isPastThreshold(offset.value, startMax.value)) reveal(Align.Start);
  else if (isPastThreshold(-offset.value, endMax.value)) reveal(Align.End);
  else close();
}

/** Checks whether a side was dragged far enough to snap open; a side narrower than the threshold must open fully. */
function isPastThreshold(travel: number, max: number): boolean {
  return max > 0 && (travel > props.threshold || travel === max);
}

function close(): void {
  offset.value = 0;
  openSide.value = null;
}

/* Focusing an action slides its side open, the gesture off or on, so the keyboard never reaches a hidden one. */
function reveal(side: InlineSide): void {
  readDirection();
  offset.value = side === Align.Start ? startMax.value : -endMax.value;
  openSide.value = side;
}

function onFocusOut(event: FocusEvent): void {
  const next = event.relatedTarget as Node | null;
  if (openSide.value && !(next && el.value?.contains(next))) close();
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === Key.Escape && openSide.value) {
    event.stopPropagation();
    close();
  }
}

function onClick(): void {
  // A mouse drag ends with a click, swallowed so it does not close what the drag opened.
  if (suppressClick) {
    suppressClick = false;
    return;
  }
  if (openSide.value) close();
}

/** Vue appends no `px` to a numeric `:style` value, so every length is spelled out. */
const startStyle = computed(() => ({ width: `${startMax.value}px` }));
const endStyle = computed(() => ({ width: `${endMax.value}px` }));

const contentStyle = computed(() => ({
  transform: `translateX(${offset.value * direction.value}px)`,
  transition: isDragging.value ? 'none' : 'transform 200ms ease-out',
  touchAction: 'pan-y',
}));

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes" @focusout="onFocusOut" @keydown="onKeydown">
    <!-- The content comes first, so Tab reaches the row before its actions; `z-10` keeps it painted over them. -->
    <div
      class="relative z-10 bg-card"
      :style="contentStyle"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerEnd"
      @pointercancel="onPointerEnd"
      @pointerleave="onPointerEnd"
      @dragstart.prevent
      @click="onClick"
    >
      <slot />
    </div>
    <div v-if="$slots.start" class="absolute inset-y-0 start-0 flex" :style="startStyle" @focusin="reveal(Align.Start)">
      <slot name="start" />
    </div>
    <div v-if="$slots.end" class="absolute inset-y-0 end-0 flex" :style="endStyle" @focusin="reveal(Align.End)">
      <slot name="end" />
    </div>
  </div>
</template>
