<script lang="ts">
import { HtmlElement, type ElementType } from '../../../foundation/dom';
import type { FontWeight, Size, SizeValue } from '../../../foundation/styles';
import type { TextAlign, TextTone } from './Text.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `Text`. */
export interface TextProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The element to render. Default `p`. */
  readonly as?: ElementType;
  /** The font size step. Default `md`. */
  readonly size?: Size;
  /** The font weight. Default `normal`. */
  readonly weight?: FontWeight;
  /** The color role. Default `default`. */
  readonly tone?: TextTone;
  /** The text alignment. */
  readonly align?: TextAlign;
  /** Truncates to one line with an ellipsis. */
  readonly isTruncated?: boolean;
  /** Sets figures to one width. */
  readonly isTabular?: boolean;
  /** Draws the text as one bar per line; defaults to the nearest `DataRegion` first load. */
  readonly isSkeleton?: boolean;
  /** The skeleton bar's width: pixels or a CSS length; defaults to the text's own width. */
  readonly skeletonWidth?: SizeValue;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { CssExtensions, useRootAttrs } from '../../../foundation/styles';
import { useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';
import { SkeletonStateLine } from '../../feedback/skeletonState/SkeletonStateLine';
import { textVariants } from './Text.variants';

/** Renders body text as a `<p>`, or as the element given to `as`. */
defineOptions({ name: 'Text', inheritAttrs: false });

defineSlots<{
  /** The text content. */
  default(): unknown;
}>();

// The boolean axes default to `undefined`, so an absent prop stays out of the recipe instead of casting to `false`.
const props = withDefaults(defineProps<TextProps>(), {
  as: HtmlElement.P,
  isTruncated: undefined,
  isTabular: undefined,
  isSkeleton: undefined,
});

const { classes, rest } = useRootAttrs(() =>
  textVariants({
    size: props.size,
    weight: props.weight,
    tone: props.tone,
    align: props.align,
    isTruncated: props.isTruncated,
    isTabular: props.isTabular,
  }),
);
const el = useTemplateRef<HTMLElement>('el');
const skeleton = useSkeletonState(() => props.isSkeleton);

/** The skeleton bar's width as a CSS length. */
const barWidth = computed(() =>
  props.skeletonWidth === undefined ? undefined : CssExtensions.toCss(props.skeletonWidth),
);

defineExpose({ el });
</script>

<template>
  <component
    :is="props.as"
    ref="el"
    :data-skeleton="skeleton.isSkeleton.value || undefined"
    v-bind="rest"
    :class="classes"
    ><SkeletonStateLine v-if="skeleton.isSkeleton.value" is-skeleton :width="barWidth"><slot /></SkeletonStateLine
    ><slot v-else
  /></component>
</template>
