<script lang="ts">
import type { SizeValue } from '../../../foundation/styles';
import { SkeletonStateShape, type SkeletonStateAnimation } from './SkeletonState.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a paragraph placeholder. */
export interface SkeletonStateTextProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The number of lines. Default `3`. */
  readonly lines?: number;
  /** The last line's width, so the block reads as a paragraph; a number is px. Default `60%`. */
  readonly lastLineWidth?: SizeValue;
  /** How the lines move; defaults to the nearest `SkeletonStateGroup`'s. */
  readonly animation?: SkeletonStateAnimation;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { CssExtensions, useRootAttrs } from '../../../foundation/styles';
import SkeletonState from './SkeletonState.vue';

/** Renders a paragraph placeholder — `lines` text skeletons with a shorter last line. */
defineOptions({ name: 'SkeletonStateText', inheritAttrs: false });

const props = withDefaults(defineProps<SkeletonStateTextProps>(), { lines: 3, lastLineWidth: '60%' });

const { classes, rest } = useRootAttrs(() => 'flex flex-col gap-2');

const el = useTemplateRef<HTMLDivElement>('el');
const count = computed(() => Math.max(1, Math.floor(props.lines)));

/** Returns the last line's width; the other lines take the block's own. */
function lineStyle(index: number): Record<string, string> | undefined {
  return index === count.value && count.value > 1 ? { width: CssExtensions.toCss(props.lastLineWidth) } : undefined;
}

defineExpose({ el });
</script>

<template>
  <div ref="el" aria-hidden="true" :class="classes" v-bind="rest">
    <SkeletonState
      v-for="index in count"
      :key="index"
      :shape="SkeletonStateShape.Text"
      :animation="props.animation"
      :style="lineStyle(index)"
    />
  </div>
</template>
