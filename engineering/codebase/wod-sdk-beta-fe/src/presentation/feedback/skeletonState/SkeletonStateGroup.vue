<script lang="ts">
import type { SkeletonStateAnimation } from './SkeletonState.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a loading region. */
export interface SkeletonStateGroupProps extends /* @vue-ignore */ NativeElementAttributes {
  /** Whether the region is loading; every `SkeletonStateSlot` inside follows it. */
  readonly isLoading: boolean;
  /** The one announcement for the region while it loads. Default `Loading…`. */
  readonly label?: string;
  /** How every skeleton inside moves. */
  readonly animation?: SkeletonStateAnimation;
}
</script>

<script setup lang="ts">
import { computed, provide, useTemplateRef } from 'vue';
import { useLocale } from '../../../foundation/i18n';
import { useRootAttrs } from '../../../foundation/styles';
import { skeletonStateGroupKey, useSkeletonStateGroup } from './SkeletonStateContext';

/** Renders a loading region that is `aria-busy`, announces once and switches its slots at the same moment. */
defineOptions({ name: 'SkeletonStateGroup', inheritAttrs: false });

const props = defineProps<SkeletonStateGroupProps>();

defineSlots<{
  /** The region: its labels, headings and actions render as they are; its values sit in slots. */
  default?(): unknown;
}>();

const locale = useLocale();
const { classes, rest } = useRootAttrs();
const el = useTemplateRef<HTMLDivElement>('el');

/* A group inside a loading region keeps painting until the outer one settles, whatever its own flag says. */
const parent = useSkeletonStateGroup();
provide(skeletonStateGroupKey, {
  isLoading: computed(() => props.isLoading || (parent?.isLoading.value ?? false)),
  isSkeleton: computed(() => parent?.isSkeleton.value ?? false),
  animation: computed(() => props.animation ?? parent?.animation.value),
});

defineExpose({ el });
</script>

<template>
  <div ref="el" :aria-busy="props.isLoading || undefined" :class="classes" v-bind="rest">
    <span v-if="props.isLoading" role="status" class="sr-only">
      {{ props.label ?? locale.t('SkeletonStateGroup.loading', undefined, 'Loading…') }}
    </span>
    <slot />
  </div>
</template>
