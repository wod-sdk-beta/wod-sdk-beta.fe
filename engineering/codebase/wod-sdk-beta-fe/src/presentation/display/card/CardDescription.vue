<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';
import { SkeletonStateLine } from '../../feedback/skeletonState/SkeletonStateLine';

/** Renders the muted line under a `CardTitle`, at body-text scale. */
defineOptions({ name: 'CardDescription', inheritAttrs: false });

defineSlots<{
  /** The description copy. */
  default(): unknown;
}>();

const { classes, rest } = useRootAttrs(() => 'text-sm text-muted-foreground');
const el = useTemplateRef<HTMLParagraphElement>('el');

/* Follows the nearest `Card` or `DataRegion` skeleton: the copy keeps its lines and turns into bars. */
const skeleton = useSkeletonState();

defineExpose({ el });
</script>

<template>
  <p ref="el" :data-skeleton="skeleton.isSkeleton.value || undefined" v-bind="rest" :class="classes">
    <SkeletonStateLine :is-skeleton="skeleton.isSkeleton.value"><slot /></SkeletonStateLine>
  </p>
</template>
