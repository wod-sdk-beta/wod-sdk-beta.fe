<script lang="ts">
import { inject, type InjectionKey, type Ref } from 'vue';
import { Orientation } from '../../../foundation/styles';
import { NumberExtensions } from '../../../foundation/numbers/NumberExtensions';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines the size limits a `ResizablePanel` gives its group, in percent. */
export interface PanelInfo {
  /** The share before any resize. */
  readonly defaultSize: number;
  /** The smallest share a resize may leave. */
  readonly minSize: number;
  /** The largest share a resize may give. */
  readonly maxSize: number;
}

/** Defines a separator as its group keeps it. */
export interface ResizableSeparatorEntry {
  /** Returns the element that places the part among the others. */
  readonly el: () => HTMLElement | null;
}

/** Defines a pane as its group keeps it. */
export interface ResizablePanelEntry extends ResizableSeparatorEntry {
  /** Returns the current limits of the pane. */
  readonly limits: () => PanelInfo;
}

/** Defines what a resizable group offers its parts; read the members live, never destructure them. */
export interface ResizableContextValue {
  /** The element of the group, which a drag is measured against. */
  readonly el: Readonly<Ref<HTMLElement | null>>;
  /** The split axis. */
  readonly orientation: Orientation;
  /** The current share of each pane, in percent. */
  readonly sizes: ReadonlyArray<number>;
  /** The limits of each pane. */
  readonly panels: ReadonlyArray<PanelInfo>;

  /** Adds a pane, which takes its place in document order. */
  readonly registerPanel: (panel: ResizablePanelEntry) => void;
  /** Removes a pane. */
  readonly unregisterPanel: (panel: ResizablePanelEntry) => void;
  /** Returns the position of a pane in the group. */
  readonly panelIndex: (panel: ResizablePanelEntry) => number;

  /** Adds a separator, which takes its place in document order. */
  readonly registerSeparator: (separator: ResizableSeparatorEntry) => void;
  /** Removes a separator. */
  readonly unregisterSeparator: (separator: ResizableSeparatorEntry) => void;
  /** Returns the position of a separator in the group. */
  readonly separatorIndex: (separator: ResizableSeparatorEntry) => number;

  /** Gives the pane before a separator a share, in percent, which the pane after it makes up for. */
  readonly resize: (separatorIndex: number, size: number) => void;
  /** Returns the two panes around a separator to their default weights. */
  readonly resetPair: (separatorIndex: number) => void;
}

/** Injects the group a resizable part belongs to. */
export const resizableContextKey: InjectionKey<ResizableContextValue> = Symbol('wod.resizablePanels');

/** Returns the group around a resizable part; throws outside one. */
export function useResizableContext(): ResizableContextValue {
  const context = inject(resizableContextKey, null);
  if (!context) throw new Error('ResizablePanelsLayout.* must be used inside <ResizablePanelsLayout>');
  return context;
}

/** Defines props for a `ResizablePanelsLayout`. */
export interface ResizablePanelsLayoutProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The split axis: panes side by side, or stacked. Default `horizontal`. */
  readonly orientation?: Orientation;
  /** The share of each pane before any resize, in percent; omitted, the panes are equal. */
  readonly defaultSizes?: ReadonlyArray<number>;
  /** The controlled share of each pane, in percent; pair it with `update:sizes`. */
  readonly sizes?: ReadonlyArray<number>;
}
</script>

<script setup lang="ts">
import { computed, onMounted, onUpdated, provide, shallowRef, useTemplateRef, watch } from 'vue';
import { DomOrderExtensions } from '../../../foundation/dom';
import { useRootAttrs } from '../../../foundation/styles';
import { useControlled } from '../../../foundation/state';
import { PanelsDirectionClass } from './ResizablePanelsLayout.variants';

/** Renders two or more panes split by draggable separators: `ResizablePanel` and `ResizableSeparator` children. */
defineOptions({ name: 'ResizablePanelsLayout', inheritAttrs: false });

defineSlots<{
  /** The panels and the separators between them. */
  default(): unknown;
}>();

const props = withDefaults(defineProps<ResizablePanelsLayoutProps>(), {
  orientation: Orientation.Horizontal,
  defaultSizes: undefined,
  sizes: undefined,
});

const emit = defineEmits<{ 'update:sizes': [sizes: ReadonlyArray<number>] }>();

const { classes, rest } = useRootAttrs(() => ['flex h-full w-full', PanelsDirectionClass[props.orientation]]);
const el = useTemplateRef<HTMLDivElement>('el');

const panels = shallowRef<ReadonlyArray<ResizablePanelEntry>>([]);
const separators = shallowRef<ReadonlyArray<ResizableSeparatorEntry>>([]);
const hasMounted = shallowRef(false);
const limits = computed(() => panels.value.map((panel) => panel.limits()));

const controlled = useControlled<ReadonlyArray<number>>({
  controlled: () => props.sizes,
  default: props.defaultSizes ?? [],
  onChange: (next) => emit('update:sizes', next),
});

/** Registration derives a layout without emitting user intent into a controlled model. */
const sizes = computed<ReadonlyArray<number>>(() => {
  const count = panels.value.length;
  const current = controlled.value.value;
  /* The panes register one by one, so before the mount the list may name panes still to come. */
  if (current.length === count || (!hasMounted.value && current.length > count)) return current;
  if (props.defaultSizes?.length === count) return props.defaultSizes;
  return Array<number>(count).fill(100 / Math.max(count, 1));
});

/** Returns the parts in document order: the same list when they already are. */
function inOrder<T extends ResizableSeparatorEntry>(parts: ReadonlyArray<T>): ReadonlyArray<T> {
  const ordered = DomOrderExtensions.inDocumentOrder(parts, (part) => part.el());
  return ordered.every((part, i) => part === parts[i]) ? parts : ordered;
}

/** Orders the parts again: one that mounts later registers last, and one that moves does not register again. */
function orderParts(): void {
  panels.value = inOrder(panels.value);
  separators.value = inOrder(separators.value);
}

onMounted(() => {
  hasMounted.value = true;
});
onUpdated(orderParts);
watch([panels, separators], orderParts, { flush: 'post' });

function resize(separatorIndex: number, size: number): void {
  const before = limits.value[separatorIndex];
  const after = limits.value[separatorIndex + 1];
  const current = sizes.value[separatorIndex]!;
  if (!before || !after || size === current) return;
  const total = current + sizes.value[separatorIndex + 1]!;
  const lower = Math.max(before.minSize, total - after.maxSize);
  const upper = Math.min(before.maxSize, total - after.minSize);
  if (![total, size, lower, upper].every(Number.isFinite) || lower > upper) return;
  const share = NumberExtensions.clamp(size, lower, upper);
  if (share === current) return;
  const next = sizes.value.slice();
  next[separatorIndex] = share;
  next[separatorIndex + 1] = total - share;
  controlled.setValue(next);
}

function resetPair(separatorIndex: number): void {
  const before = limits.value[separatorIndex];
  const after = limits.value[separatorIndex + 1];
  if (!before || !after) return;
  const total = sizes.value[separatorIndex]! + sizes.value[separatorIndex + 1]!;
  const weights = before.defaultSize + after.defaultSize;
  resize(separatorIndex, weights > 0 ? (total * before.defaultSize) / weights : total / 2);
}

provide(resizableContextKey, {
  el,
  get orientation() {
    return props.orientation;
  },
  get sizes() {
    return sizes.value;
  },
  get panels() {
    return limits.value;
  },
  registerPanel: (panel) => {
    panels.value = [...panels.value, panel];
  },
  unregisterPanel: (panel) => {
    panels.value = panels.value.filter((entry) => entry !== panel);
  },
  panelIndex: (panel) => panels.value.indexOf(panel),
  registerSeparator: (separator) => {
    separators.value = [...separators.value, separator];
  },
  unregisterSeparator: (separator) => {
    separators.value = separators.value.filter((entry) => entry !== separator);
  },
  separatorIndex: (separator) => separators.value.indexOf(separator),
  resize,
  resetPair,
});

defineExpose({ el });
</script>

<template>
  <div ref="el" :data-orientation="orientation" v-bind="rest" :class="classes">
    <slot />
  </div>
</template>
