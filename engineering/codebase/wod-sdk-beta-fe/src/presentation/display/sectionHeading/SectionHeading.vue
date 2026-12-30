<script lang="ts">
import { Size, useRootAttrs } from '../../../foundation/styles';
import { HeadingSize, type HeadingLevel } from '../heading/Heading.variants';
import { TextTone } from '../text/Text.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a section's header. */
export interface SectionHeadingProps extends /* @vue-ignore */ Omit<NativeElementAttributes, 'title'> {
  /** The title. The `title` slot is its rich override. */
  readonly title?: string | number;

  /** The supporting line under the title. The `description` slot is its rich override. */
  readonly description?: string | number;

  /** The heading level. Default `2`. */
  readonly level?: HeadingLevel;

  /** The title size. Default `lg`. */
  readonly size?: Extract<
    HeadingSize,
    typeof HeadingSize.Md | typeof HeadingSize.Lg | typeof HeadingSize.Xl | typeof HeadingSize.Xxl
  >;

  /** The border under the header. Default `true`. */
  readonly hasBorder?: boolean;

  /** Draws the title, description and actions as skeletons, border and layout kept. */
  readonly isSkeleton?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { useHasSlot } from '../../../foundation/dom';
import { provideSkeletonState, useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';
import Heading from '../heading/Heading.vue';
import Text from '../text/Text.vue';

/** Renders a section header: a title, an optional description, and actions that wrap on a narrow page. */
defineOptions({ name: 'SectionHeading', inheritAttrs: false });

defineSlots<{
  /** The rich override for the `title` prop. */
  title?(): unknown;

  /** The rich override for the `description` prop. */
  description?(): unknown;

  /** The section's actions, at the end of the row; usually buttons. */
  actions?(): unknown;
}>();

const props = withDefaults(defineProps<SectionHeadingProps>(), {
  level: 2,
  size: HeadingSize.Lg,
  hasBorder: true,
  isSkeleton: undefined,
});

const el = useTemplateRef<HTMLElement>('el');

/* The `Heading`, `Text` and action buttons inside each draw their own skeleton from this one flag. */
const skeleton = useSkeletonState(() => props.isSkeleton);
provideSkeletonState(skeleton);

const hasDescriptionSlot = useHasSlot('description');
const hasDescription = computed(() => Boolean(props.description) || hasDescriptionSlot.value);

const { classes, rest } = useRootAttrs(() => [
  'flex items-start justify-between gap-4 pb-3',
  props.hasBorder && 'border-b border-border',
]);

defineExpose({ el });
</script>

<template>
  <header ref="el" :data-skeleton="skeleton.isSkeleton.value || undefined" v-bind="rest" :class="classes">
    <div class="flex min-w-0 flex-col gap-1">
      <Heading :level="props.level" :size="props.size">
        <slot name="title">{{ props.title }}</slot>
      </Heading>
      <Text v-if="hasDescription" :size="Size.Sm" :tone="TextTone.Muted">
        <slot name="description">{{ props.description }}</slot>
      </Text>
    </div>
    <div v-if="$slots.actions" class="flex max-w-full shrink-0 flex-wrap items-center gap-2">
      <slot name="actions" />
    </div>
  </header>
</template>
