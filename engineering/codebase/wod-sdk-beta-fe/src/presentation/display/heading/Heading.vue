<script lang="ts">
import type { Align, FontWeight, SizeValue } from '../../../foundation/styles';
import type { HeadingLevel, HeadingSize } from './Heading.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `Heading`. */
export interface HeadingProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The outline level, 1 to 6; the visual size is set apart, through `size`. Default 2. */
  readonly level?: HeadingLevel;
  /** The visual size step. Default `lg`. */
  readonly size?: HeadingSize;
  /** The font weight. Default `semibold`. */
  readonly weight?: FontWeight;
  /** The text alignment. */
  readonly align?: Align;
  /** Draws the heading as one bar per line; defaults to the nearest `DataRegion` first load. */
  readonly isSkeleton?: boolean;
  /** The skeleton bar's width: pixels or a CSS length; defaults to the heading's own width. */
  readonly skeletonWidth?: SizeValue;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { CssExtensions, useRootAttrs } from '../../../foundation/styles';
import { useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';
import { SkeletonStateLine } from '../../feedback/skeletonState/SkeletonStateLine';
import { HeadingTag, headingVariants } from './Heading.variants';

/** Renders a heading whose tag (`h1`-`h6`) and visual size are set independently. */
defineOptions({ name: 'Heading', inheritAttrs: false });

defineSlots<{
  /** The heading's copy. */
  default(): unknown;
}>();

const props = withDefaults(defineProps<HeadingProps>(), { level: 2, isSkeleton: undefined });

const { classes, rest } = useRootAttrs(() =>
  headingVariants({ size: props.size, weight: props.weight, align: props.align }),
);
const el = useTemplateRef<HTMLHeadingElement>('el');
const skeleton = useSkeletonState(() => props.isSkeleton);

const tag = computed(() => HeadingTag[props.level]);

/** The skeleton bar's width as a CSS length. */
const barWidth = computed(() =>
  props.skeletonWidth === undefined ? undefined : CssExtensions.toCss(props.skeletonWidth),
);

defineExpose({ el });
</script>

<template>
  <component :is="tag" ref="el" :data-skeleton="skeleton.isSkeleton.value || undefined" v-bind="rest" :class="classes"
    ><SkeletonStateLine v-if="skeleton.isSkeleton.value" is-skeleton :width="barWidth"><slot /></SkeletonStateLine
    ><slot v-else
  /></component>
</template>
