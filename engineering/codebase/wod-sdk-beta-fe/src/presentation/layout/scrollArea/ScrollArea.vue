<script lang="ts">
import { Axis } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `ScrollArea`. */
export interface ScrollAreaProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The scroll axis. Default `vertical`. */
  readonly axis?: Axis;

  /** Whether the scrollbar thumb fades while idle, keeping its track. Default `false`. */
  readonly hasAutoHideScrollbar?: boolean;
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useScrollActivity } from '../../../foundation/dom';
import { useRootAttrs } from '../../../foundation/styles';
import { scrollAreaVariants } from './ScrollArea.variants';

/** Renders a native scroll container on one axis or both. */
defineOptions({ name: 'ScrollArea', inheritAttrs: false });

const props = withDefaults(defineProps<ScrollAreaProps>(), {
  axis: Axis.Vertical,
  hasAutoHideScrollbar: false,
});

defineSlots<{
  /** The scrollable content. */
  default?(): unknown;
}>();

const { classes, rest } = useRootAttrs(() =>
  scrollAreaVariants({ axis: props.axis, hasAutoHideScrollbar: props.hasAutoHideScrollbar }),
);
const el = useTemplateRef<HTMLDivElement>('el');
useScrollActivity(el, () => props.hasAutoHideScrollbar);

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes"><slot /></div>
</template>
