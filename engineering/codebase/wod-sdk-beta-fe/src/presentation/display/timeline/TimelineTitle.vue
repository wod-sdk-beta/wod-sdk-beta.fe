<script lang="ts">
/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- exported name; attributes fall through. */
export interface TimelineTitleProps {}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';

/** Renders the headline of a `TimelineItem`, at the rail title weight. */
defineOptions({ name: 'TimelineTitle', inheritAttrs: false });

defineSlots<{
  /** The title copy. */
  default(): unknown;
}>();

const { classes, rest } = useRootAttrs(() => 'text-sm font-medium text-foreground');
const el = useTemplateRef<HTMLHeadingElement>('el');

defineExpose({ el });
</script>

<template>
  <h4 ref="el" v-bind="rest" :class="classes"><slot /></h4>
</template>
