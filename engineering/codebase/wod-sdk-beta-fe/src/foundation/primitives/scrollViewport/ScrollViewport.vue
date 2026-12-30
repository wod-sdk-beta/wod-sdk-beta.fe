<script lang="ts">
import type { HTMLAttributes } from 'vue';

/** Defines the props of `ScrollViewport`. */
export interface ScrollViewportProps extends /* @vue-ignore */ HTMLAttributes {
  /** The fixed height, a pixel number or a CSS length; omit to size to the container. */
  readonly height?: number | string;

  /** The height cap the content grows to before it scrolls. */
  readonly maxHeight?: number | string;

  /**
   * Animates height and opacity changes, except under reduced motion.
   * @default false
   */
  readonly isAnimated?: boolean;

  /**
   * Fades the scrollbar thumb while idle, keeping its track.
   * @default false
   */
  readonly hasAutoHideScrollbar?: boolean;
}
</script>

<script setup lang="ts">
import { computed, normalizeStyle, useAttrs, useTemplateRef } from 'vue';
import { useRootAttrs } from '../../styles/hooks/UseRootAttrs';
import { useReducedMotion } from '../../device/hooks/UseReducedMotion';
import { useScrollActivity } from '../../dom/hooks/UseScrollActivity';

/** A scroll container with a stable scrollbar gutter, exposing its node as `el`. */
defineOptions({ name: 'ScrollViewport', inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    height?: number | string;
    maxHeight?: number | string;
    isAnimated?: boolean;
    hasAutoHideScrollbar?: boolean;
  }>(),
  { hasAutoHideScrollbar: false },
);

defineSlots<{
  /** The scrollable content inside the viewport. */
  default(): unknown;
}>();

const attrs = useAttrs();
const el = useTemplateRef<HTMLDivElement>('el');
const reducedMotion = useReducedMotion();
useScrollActivity(el, () => props.hasAutoHideScrollbar);

const transitionsOn = computed(() => props.isAnimated && !reducedMotion.value);

const sizeStyle = computed(() =>
  normalizeStyle([
    {
      height: typeof props.height === 'number' ? `${props.height}px` : props.height,
      maxHeight: typeof props.maxHeight === 'number' ? `${props.maxHeight}px` : props.maxHeight,
      scrollbarGutter: 'stable',
    },
    attrs.style,
  ]),
);

const { classes, rest } = useRootAttrs(
  () => [
    'overflow-y-auto overflow-x-hidden',
    props.hasAutoHideScrollbar && 'scrollbar-auto-hide',
    transitionsOn.value && 'transition-[height,opacity] duration-200 ease-out',
  ],
  ['style'],
);

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes" :style="sizeStyle"><slot /></div>
</template>
