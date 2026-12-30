<script lang="ts">
import { CornerPosition } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `BadgeOverlay`. */
export interface BadgeOverlayProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The corner the badge sits on, mirrored in right-to-left. Default `top-end`. */
  readonly position?: CornerPosition;

  /** Hides the badge, such as while a count is zero. */
  readonly isHidden?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { cn, useRootAttrs } from '../../../foundation/styles';
import { BadgeOverlayPositionClass } from './BadgeOverlay.variants';

/** Renders a badge, dot or icon pinned to a corner of the child it wraps. */
defineOptions({ name: 'BadgeOverlay', inheritAttrs: false });

defineSlots<{
  /** The element to overlay on, such as an avatar, a button or an image. */
  default(): unknown;

  /** The badge content, such as a count, a dot or an icon. */
  badge(): unknown;
}>();

const props = withDefaults(defineProps<BadgeOverlayProps>(), { position: CornerPosition.TopEnd });

const { classes, rest } = useRootAttrs(() => 'relative inline-flex');
const el = useTemplateRef<HTMLDivElement>('el');

const badgeClasses = computed(() => cn('absolute z-raised', BadgeOverlayPositionClass[props.position]));

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes">
    <slot />
    <span v-if="!props.isHidden" :class="badgeClasses"><slot name="badge" /></span>
  </div>
</template>
