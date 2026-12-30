<script lang="ts">
import { Orientation } from '../../../foundation/styles';
import { Key, type InlineKeys } from '../../../foundation/dom';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `ResizableSeparator`. */
export interface ResizableSeparatorProps extends /* @vue-ignore */ NativeElementAttributes {
  /** Whether the separator is inert: no drag, keys or reset. Default `false`. */
  readonly isDisabled?: boolean;
}

/** @internal The arrows that move the separator of stacked panes. */
const VerticalKeys: InlineKeys = { next: Key.ArrowDown, previous: Key.ArrowUp };

/** @internal The share of the group one arrow press moves, in percent. */
const NudgeStep = 1;

/** @internal The share of the group one arrow press with Shift moves, in percent. */
const LargeNudgeStep = 10;
</script>

<script setup lang="ts">
import { computed, onUnmounted, useTemplateRef, watch } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { dataAttr, isRightToLeft, KeyExtensions } from '../../../foundation/dom';
import { useTrackDrag, type TrackPoint } from '../../forms/UseTrackDrag';
import { useResizableContext, type ResizableSeparatorEntry } from './ResizablePanelsLayout.vue';
import { resizableSeparatorVariants } from './ResizableSeparator.variants';

/** Renders the draggable rule between two `ResizablePanel`s: arrow keys nudge it, a double click resets it. */
defineOptions({ name: 'ResizableSeparator', inheritAttrs: false });

const props = withDefaults(defineProps<ResizableSeparatorProps>(), { isDisabled: false });

const context = useResizableContext();
const { classes, rest } = useRootAttrs(() =>
  resizableSeparatorVariants({ orientation: context.orientation, isDisabled: props.isDisabled }),
);
const el = useTemplateRef<HTMLDivElement>('el');

const separator: ResizableSeparatorEntry = { el: () => el.value };
context.registerSeparator(separator);
onUnmounted(() => context.unregisterSeparator(separator));

const index = computed(() => context.separatorIndex(separator));

/** Where the running drag began, and the share of the pane before the separator there. */
let start: { readonly at: number; readonly size: number } | null = null;

/** Returns the pointer's place along the split, from the edge the first pane sits at. */
function placeOf(point: TrackPoint): number {
  if (context.orientation === Orientation.Vertical) return point.y;
  return isRightToLeft(el.value) ? 1 - point.x : point.x;
}

const { isDragging, listeners } = useTrackDrag({
  el: context.el,
  isInactive: () => props.isDisabled,
  onStart: (point) => {
    start = { at: placeOf(point), size: context.sizes[index.value] ?? 0 };
  },
  onMove: (point) => {
    if (start) context.resize(index.value, start.size + (placeOf(point) - start.at) * 100);
  },
  onEnd: () => {
    start = null;
  },
});

/* A split that turns under the pointer leaves the drag without a starting place. */
watch(
  () => context.orientation,
  () => {
    start = null;
  },
);

/* The pointer leaves the thin rule while it drags, so the page shows the resize cursor meanwhile. */
watch(isDragging, (isActive, _was, onCleanup) => {
  if (!isActive) return;
  const { style } = document.body;
  const value = style.getPropertyValue('cursor');
  const priority = style.getPropertyPriority('cursor');
  style.setProperty('cursor', context.orientation === Orientation.Horizontal ? 'col-resize' : 'row-resize');
  onCleanup(() => style.setProperty('cursor', value, priority));
});

function handleKeydown(event: KeyboardEvent): void {
  if (props.isDisabled || event.defaultPrevented) return;
  const { next, previous } =
    context.orientation === Orientation.Vertical ? VerticalKeys : KeyExtensions.inlineKeys(isRightToLeft(el.value));
  if (event.key !== next && event.key !== previous) return;
  event.preventDefault();
  const step = event.shiftKey ? LargeNudgeStep : NudgeStep;
  context.resize(index.value, (context.sizes[index.value] ?? 0) + (event.key === next ? step : -step));
}

function handleDblclick(event: MouseEvent): void {
  if (props.isDisabled || event.defaultPrevented) return;
  context.resetPair(index.value);
}

/* The separator lies across the split: side-by-side panes have a vertical one. */
const ariaOrientation = computed(() =>
  context.orientation === Orientation.Horizontal ? Orientation.Vertical : Orientation.Horizontal,
);

/* The pane before the separator, which the arrows toward the end grow. */
const ariaValueNow = computed(() => Math.round(context.sizes[index.value] ?? 50));
const panelBefore = computed(() => context.panels[index.value]);

defineExpose({ el });
</script>

<template>
  <div
    ref="el"
    role="separator"
    :aria-orientation="ariaOrientation"
    :aria-valuenow="ariaValueNow"
    :aria-valuemin="panelBefore?.minSize ?? 0"
    :aria-valuemax="panelBefore?.maxSize ?? 100"
    :aria-disabled="props.isDisabled || undefined"
    :tabindex="props.isDisabled ? -1 : 0"
    :data-dragging="dataAttr(isDragging)"
    v-bind="rest"
    :class="classes"
    v-on="listeners"
    @keydown="handleKeydown"
    @dblclick="handleDblclick"
  />
</template>
