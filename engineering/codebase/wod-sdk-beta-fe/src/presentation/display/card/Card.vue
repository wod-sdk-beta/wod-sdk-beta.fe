<script lang="ts">
import {
  Padding,
  Radius,
  SurfaceVariant,
  type SurfaceElevation,
  type SurfaceAmbient,
  type SurfacePadding,
  type SurfaceRadius,
  type Tone,
} from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the card, spelled out because the SFC compiler cannot read the surface variant types. */
export interface CardProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The optional ambient surface treatment. */
  readonly ambient?: SurfaceAmbient;
  /** The visual recipe, such as `surface`, `outline` or `glass`. Default `surface`. */
  readonly variant?: SurfaceVariant;
  /** The color tone the recipe is tinted with. */
  readonly tone?: Tone;
  /** The corner rounding. Default `lg`. */
  readonly radius?: SurfaceRadius;
  /** The inner spacing step. Default `none`. */
  readonly padding?: SurfacePadding;
  /** The shadow depth. Default `1`. */
  readonly elevation?: SurfaceElevation;
  /** Keeps the card's chrome and draws everything inside as skeletons; defaults to the nearest `DataRegion`. */
  readonly isSkeleton?: boolean;
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { surfaceVariants, useRootAttrs } from '../../../foundation/styles';
import { provideSkeletonState, useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';
import { CardLinkHostClass } from './Card.variants';

/** Renders a raised surface that groups content; `CardHeader`, `CardBody` and `CardFooter` frame its parts. */
defineOptions({ name: 'Card', inheritAttrs: false });

defineSlots<{
  /** The card content. */
  default(): unknown;
}>();

const props = withDefaults(defineProps<CardProps>(), { isSkeleton: undefined });

const { classes, rest } = useRootAttrs(() => [
  surfaceVariants({
    variant: props.variant ?? SurfaceVariant.Surface,
    tone: props.tone,
    radius: props.radius ?? Radius.Lg,
    padding: props.padding ?? Padding.None,
    elevation: props.elevation ?? 1,
    ambient: props.ambient,
  }),
  CardLinkHostClass,
]);
const el = useTemplateRef<HTMLDivElement>('el');

/* The chrome stays; one flag here switches the title, description and every component inside. */
const skeleton = useSkeletonState(() => props.isSkeleton);
provideSkeletonState(skeleton);

defineExpose({ el });
</script>

<template>
  <div
    ref="el"
    :data-skeleton="skeleton.isSkeleton.value || undefined"
    :aria-busy="props.isSkeleton || undefined"
    v-bind="rest"
    :class="classes"
  >
    <slot />
  </div>
</template>
