<script lang="ts">
import { Orientation } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the windowed scroll area. */
export interface VirtualScrollAreaProps<T> extends /* @vue-ignore */ NativeElementAttributes {
  /** The full item list; only the rows near the viewport render. */
  readonly items: ReadonlyArray<T>;

  /** Each item's size along the scroll axis in px — exact, or the estimate when `hasVariableSize`. */
  readonly itemSize: number | ((index: number) => number);

  /** Whether rendered items are measured, so rows of unknown size settle to their real size. Default `false`. */
  readonly hasVariableSize?: boolean;

  /** Extra items rendered beyond each edge of the viewport. Default 3. */
  readonly overscan?: number;

  /** Whether the area scrolls horizontally instead of vertically. Default `false`. */
  readonly isHorizontal?: boolean;

  /** Stable identity per item, so measurements survive reorders. Default the index. */
  readonly getKey?: (item: T, index: number) => string | number;

  /** How many items before the end the rendered window must reach to report `end-reached`. Default 5. */
  readonly endThreshold?: number;

  /** Whether the scrollbar thumb fades while idle, keeping its track. Default `false`. */
  readonly hasAutoHideScrollbar?: boolean;
}
</script>

<script setup lang="ts" generic="T">
import { computed, onBeforeUnmount, onMounted, useTemplateRef, watch, type CSSProperties } from 'vue';
import { useScrollActivity } from '../../../foundation/dom';
import { useRootAttrs } from '../../../foundation/styles';
import { useVirtualList, type VirtualItem } from '../../../foundation/virtualization';

/** Renders a scroll area that keeps only the rows near its viewport in the DOM; size it by `class` or `style`. */
defineOptions({ name: 'VirtualScrollArea', inheritAttrs: false });

defineSlots<{
  /** One rendered item. */
  default(props: { item: T; index: number }): unknown;

  /** The content shown when `items` is empty. */
  emptyContent?(): unknown;
}>();

const props = withDefaults(defineProps<VirtualScrollAreaProps<T>>(), {
  hasVariableSize: false,
  overscan: undefined,
  isHorizontal: false,
  getKey: undefined,
  endThreshold: 5,
  hasAutoHideScrollbar: false,
});

const emit = defineEmits<{
  /** Fires once per list length when the rendered window reaches within `endThreshold` items of the end. */
  'end-reached': [];
}>();

const { classes, rest } = useRootAttrs(() => [
  'relative overflow-auto',
  props.hasAutoHideScrollbar && 'scrollbar-auto-hide',
]);
const viewport = useTemplateRef<HTMLDivElement>('viewport');
useScrollActivity(viewport, () => props.hasAutoHideScrollbar);

const list = useVirtualList({
  count: () => props.items.length,
  estimateSize: (index) => (typeof props.itemSize === 'function' ? props.itemSize(index) : props.itemSize),
  target: viewport,
  overscan: () => props.overscan,
  isHorizontal: () => props.isHorizontal,
  getKey: (index) => (props.getKey ? props.getKey(props.items[index] as T, index) : index),
});

/** @internal The list length that already reported `end-reached`, so each length reports once. */
let reportedLength: number | null = null;

/** @internal The one observer measuring every rendered row, created on mount when sizes vary. */
let observer: ResizeObserver | null = null;

/** @internal The rows the observer currently watches, by element. */
const observedRows = new Map<Element, number>();

const virtualItems = list.virtualItems;

/** The spacer that gives the scrollbar the full list's size. */
const spacerStyle = computed<CSSProperties>(() =>
  props.isHorizontal
    ? { width: `${list.totalSize.value}px`, height: '100%' }
    : { height: `${list.totalSize.value}px`, width: '100%' },
);

/** Reports `end-reached` once per length when the rendered window nears the end. */
watch(
  () => [list.range.value.endIndex, props.items.length] as const,
  ([endIndex, length]) => {
    if (length === 0 || endIndex < 0) return;
    const threshold = Math.max(0, Math.round(Number.isFinite(props.endThreshold) ? props.endThreshold : 0));
    if (endIndex < length - 1 - threshold || reportedLength === length) return;
    reportedLength = length;
    emit('end-reached');
  },
  { flush: 'post' },
);

onMounted(() => {
  if (typeof ResizeObserver === 'undefined') return;
  observer = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const index = observedRows.get(entry.target);
      if (index === undefined) continue;
      const box = entry.borderBoxSize?.[0];
      const size = props.isHorizontal
        ? (box?.inlineSize ?? entry.contentRect.width)
        : (box?.blockSize ?? entry.contentRect.height);
      if (size > 0) list.measureItem(index, size);
    }
  });
  for (const row of observedRows.keys()) observer.observe(row);
});

onBeforeUnmount(() => {
  observer?.disconnect();
  observer = null;
  observedRows.clear();
});

/** The position of one rendered row along the scroll axis. */
function rowStyle(item: VirtualItem): CSSProperties {
  const size = props.hasVariableSize ? undefined : `${item.size}px`;
  if (!props.isHorizontal) {
    const transform = `translateY(${item.start}px)`;
    return { position: 'absolute', top: 0, insetInlineStart: 0, width: '100%', height: size, transform };
  }
  // The inline inset mirrors with the page; `max-content` keeps a row near the end from shrinking to what is left.
  const insetInlineStart = `${item.start}px`;
  return { position: 'absolute', top: 0, insetInlineStart, height: '100%', width: size ?? 'max-content' };
}

/** Tracks a rendered row for measurement while sizes vary; releases it when it unmounts. */
function bindRow(node: unknown, index: number): void {
  if (!props.hasVariableSize) return;
  const row = node as Element | null;
  if (!row) return;
  const previous = observedRows.get(row);
  observedRows.set(row, index);
  if (previous === undefined) observer?.observe(row);
}

/** Stops measuring rows that left the window. */
watch(
  virtualItems,
  () => {
    for (const row of [...observedRows.keys()]) {
      if (row.isConnected) continue;
      observer?.unobserve(row);
      observedRows.delete(row);
    }
  },
  { flush: 'post' },
);

defineExpose({ el: viewport, scrollToIndex: list.scrollToIndex });
</script>

<template>
  <div
    ref="viewport"
    v-bind="rest"
    :class="classes"
    :data-orientation="isHorizontal ? Orientation.Horizontal : Orientation.Vertical"
  >
    <slot v-if="items.length === 0" name="emptyContent" />
    <div v-else class="relative" :style="spacerStyle">
      <div
        v-for="virtual in virtualItems"
        :key="virtual.key"
        :ref="(node) => bindRow(node, virtual.index)"
        :data-index="virtual.index"
        :style="rowStyle(virtual)"
      >
        <slot :item="items[virtual.index] as T" :index="virtual.index" />
      </div>
    </div>
  </div>
</template>
