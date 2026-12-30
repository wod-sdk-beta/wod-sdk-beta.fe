<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';
import { SkeletonStateLine } from '../../feedback/skeletonState/SkeletonStateLine';

/** Renders the `h3` title line of a `Card`, at heading weight and tight leading. */
defineOptions({ name: 'CardTitle', inheritAttrs: false });

defineSlots<{
  /** The title copy. */
  default(): unknown;
}>();

const { classes, rest } = useRootAttrs(() => 'text-lg font-semibold tracking-tight');
const el = useTemplateRef<HTMLHeadingElement>('el');

/* Follows the nearest `Card` or `DataRegion` skeleton: the copy keeps its lines and turns into bars. */
const skeleton = useSkeletonState();

defineExpose({ el });
</script>

<template>
  <h3 ref="el" :data-skeleton="skeleton.isSkeleton.value || undefined" v-bind="rest" :class="classes">
    <SkeletonStateLine :is-skeleton="skeleton.isSkeleton.value"><slot /></SkeletonStateLine>
  </h3>
</template>
