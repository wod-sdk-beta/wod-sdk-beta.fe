<script lang="ts">
import { cn, useRootAttrs } from '../../../foundation/styles';
import type { SkeletonStateAnimation, SkeletonStateShape } from './SkeletonState.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a placeholder shaped by the value it hides. */
export interface SkeletonStateSlotProps extends /* @vue-ignore */ NativeElementAttributes {
  /** Overrides the nearest `SkeletonStateGroup`'s loading flag. */
  readonly isLoading?: boolean;
  /** The placeholder's corners; its size always comes from the content. Default `text`. */
  readonly shape?: SkeletonStateShape;
  /** Renders a block-level wrapper for block content — bars, charts, cards. Default `false`. */
  readonly isBlock?: boolean;
  /** How the placeholder moves; defaults to the nearest `SkeletonStateGroup`'s. */
  readonly animation?: SkeletonStateAnimation;
}
</script>

<script setup lang="ts">
import { computed, useAttrs, useTemplateRef } from 'vue';

import { dataAttr, HtmlElement } from '../../../foundation/dom';
import { skeletonSlotVariants } from './SkeletonState.variants';
import { useSkeletonStateGroup } from './SkeletonStateContext';

/** Wraps a value and, while loading, paints a placeholder its size over the mounted, invisible content. */
defineOptions({ name: 'SkeletonStateSlot', inheritAttrs: false });

/* `isLoading: undefined` matters: Vue casts an absent boolean to `false`, which would override the group. */
const props = withDefaults(defineProps<SkeletonStateSlotProps>(), { isLoading: undefined, isBlock: false });

defineSlots<{
  /** The value; its size shapes the placeholder while loading. */
  default?(): unknown;
}>();

const attrs = useAttrs();
const el = useTemplateRef<HTMLElement>('el');
const group = useSkeletonStateGroup();
const loading = computed(() => props.isLoading ?? group?.isLoading.value ?? false);

/** The placeholder merges last, so a caller's text colour or background cannot show through it. */
const classes = computed(() =>
  cn(
    props.isBlock ? 'block' : 'inline-block',
    attrs.class as string | undefined,
    loading.value && skeletonSlotVariants({ shape: props.shape, animation: props.animation ?? group?.animation.value }),
  ),
);

const { rest } = useRootAttrs();

defineExpose({ el });
</script>

<template>
  <component
    :is="props.isBlock ? HtmlElement.Div : HtmlElement.Span"
    ref="el"
    v-bind="rest"
    :class="classes"
    :aria-hidden="loading || undefined"
    :data-loading="dataAttr(loading)"
  >
    <slot />
  </component>
</template>
