<script lang="ts">
import { useRootAttrs } from '../../../foundation/styles';
import type { SkeletonStateAnimation, SkeletonStateShape } from './SkeletonState.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a placeholder block. */
export interface SkeletonStateProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The placeholder shape. */
  readonly shape?: SkeletonStateShape;
  /** How the placeholder moves; defaults to the nearest `SkeletonStateGroup`'s, else `pulse`. */
  readonly animation?: SkeletonStateAnimation;
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';

import { skeletonVariants } from './SkeletonState.variants';
import { useSkeletonStateGroup } from './SkeletonStateContext';

/** Renders a placeholder block for loading content; size it by `class`, or pass `shape="rect"` for a block. */
defineOptions({ name: 'SkeletonState', inheritAttrs: false });

const props = defineProps<SkeletonStateProps>();

defineSlots<{
  /** The content shaping the placeholder. Sizing classes alone when omitted. */
  default?(): unknown;
}>();

const el = useTemplateRef<HTMLDivElement>('el');

const group = useSkeletonStateGroup();
const { classes, rest } = useRootAttrs(() =>
  skeletonVariants({ shape: props.shape, animation: props.animation ?? group?.animation.value }),
);

defineExpose({ el });
</script>

<template>
  <div ref="el" aria-hidden="true" v-bind="rest" :class="classes"><slot /></div>
</template>
