<script lang="ts">
import { Orientation } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `ResizablePanel`; sizes are percentages of the group. */
export interface ResizablePanelProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The share the pane takes before any resize, and the weight a reset restores. Default 100. */
  readonly defaultSize?: number;

  /** The smallest share a resize may leave the pane. Default 0. */
  readonly minSize?: number;

  /** The largest share a resize may give the pane. Default 100. */
  readonly maxSize?: number;
}
</script>

<script setup lang="ts">
import { computed, onUnmounted, useTemplateRef, type CSSProperties } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { useResizableContext, type ResizablePanelEntry } from './ResizablePanelsLayout.vue';

/** Renders one pane of a `ResizablePanelsLayout`, which it joins in document order. */
defineOptions({ name: 'ResizablePanel', inheritAttrs: false });

const props = withDefaults(defineProps<ResizablePanelProps>(), {
  defaultSize: 100,
  minSize: 0,
  maxSize: 100,
});

defineSlots<{
  /** The pane content. */
  default?(): unknown;
}>();

const context = useResizableContext();
const { classes, rest } = useRootAttrs(() => 'overflow-auto');
const el = useTemplateRef<HTMLDivElement>('el');

const panel: ResizablePanelEntry = { el: () => el.value, limits: () => props };
context.registerPanel(panel);
onUnmounted(() => context.unregisterPanel(panel));

const index = computed(() => context.panelIndex(panel));
const size = computed(() => context.sizes[index.value] ?? props.defaultSize);

const styles = computed<CSSProperties>(() =>
  context.orientation === Orientation.Horizontal
    ? { width: `${size.value}%`, height: '100%' }
    : { height: `${size.value}%`, width: '100%' },
);

defineExpose({ el });
</script>

<template>
  <div ref="el" :data-panel-index="index" v-bind="rest" :class="classes" :style="styles">
    <slot />
  </div>
</template>
