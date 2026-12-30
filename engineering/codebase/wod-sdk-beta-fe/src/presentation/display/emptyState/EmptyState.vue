<script lang="ts">
import type { IconAdapter } from '../../../foundation/icons';
import { Size, type ControlSize } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for an `EmptyState`. */
export interface EmptyStateProps extends /* @vue-ignore */ Omit<NativeElementAttributes, 'title'> {
  /** The empty collection's copy; the `title` slot is the rich override. */
  readonly title: string | number;

  /** The copy below the title; the `description` slot is the rich override. */
  readonly description?: string | number;

  /** The glyph in the disc above the copy; the `icon` slot wins. */
  readonly icon?: IconAdapter;

  /** The visual size. Default `md`. */
  readonly size?: ControlSize;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { Icon } from '../../../foundation/icons';
import { cn, useRootAttrs } from '../../../foundation/styles';
import { TextTone } from '../text/Text.variants';
import Text from '../text/Text.vue';
import {
  EmptyStateDiscClass,
  EmptyStateDiscSizeClass,
  EmptyStateIconSize,
  EmptyStateWrapClass,
} from './EmptyState.variants';

/** Renders centred no-results copy with an optional icon, description and actions. */
defineOptions({ name: 'EmptyState', inheritAttrs: false });

defineSlots<{
  /** The icon, centered in a tinted disc. */
  icon?(): unknown;
  /** The copy, in place of the `title` prop. */
  title?(): unknown;
  /** The copy below the title, in place of the `description` prop. */
  description?(): unknown;
  /** The actions, usually one or two `Button`s. */
  actions?(): unknown;
}>();

const props = withDefaults(defineProps<EmptyStateProps>(), {
  description: undefined,
  icon: undefined,
  size: Size.Md,
});

const { classes, rest } = useRootAttrs(() => [
  'flex flex-col items-center text-center',
  EmptyStateWrapClass[props.size],
]);
const el = useTemplateRef<HTMLDivElement>('el');

const textSize = computed(() => (props.size === Size.Lg ? Size.Md : Size.Sm));

const discClasses = computed(() => cn(EmptyStateDiscClass, EmptyStateDiscSizeClass[props.size]));

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes">
    <div v-if="$slots.icon || props.icon" :class="discClasses">
      <slot name="icon"><Icon v-if="props.icon" :icon="props.icon" :size="EmptyStateIconSize[props.size]" /></slot>
    </div>
    <Text :tone="TextTone.Muted" :size="textSize">
      <slot name="title">{{ props.title }}</slot>
    </Text>
    <Text v-if="props.description !== undefined || $slots.description" :tone="TextTone.Muted" :size="textSize">
      <slot name="description">{{ props.description }}</slot>
    </Text>
    <div v-if="$slots.actions" class="mt-2 flex items-center gap-2"><slot name="actions" /></div>
  </div>
</template>
