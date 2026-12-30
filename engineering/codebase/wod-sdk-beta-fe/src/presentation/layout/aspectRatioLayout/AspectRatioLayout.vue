<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for an `AspectRatioLayout`. */
export interface AspectRatioLayoutProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The width over the height. Default 1, a square. */
  readonly ratio?: number;
}
</script>

<script setup lang="ts">
import { computed, normalizeStyle, useAttrs, useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';

/** Renders a box locked to an aspect ratio; a child such as an image positions itself to fill it. */
defineOptions({ name: 'AspectRatioLayout', inheritAttrs: false });

const props = withDefaults(defineProps<AspectRatioLayoutProps>(), { ratio: 1 });

defineSlots<{
  /** The content stretched to fill the locked ratio. */
  default?(): unknown;
}>();

const attrs = useAttrs();
const { classes, rest } = useRootAttrs(() => 'relative w-full', ['style']);
const el = useTemplateRef<HTMLDivElement>('el');

/** The ratio, then the caller's `style`, which wins. */
const styles = computed(() => normalizeStyle([{ aspectRatio: `${props.ratio}` }, attrs.style]));

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes" :style="styles"><slot /></div>
</template>
