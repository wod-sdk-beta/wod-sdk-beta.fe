<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- exported name; attributes fall through. */
export interface TimelineTitleProps extends /* @vue-ignore */ NativeElementAttributes {}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';

/** Renders the headline of a `TimelineItem`, at the rail title weight. */
defineOptions({ name: 'TimelineTitle', inheritAttrs: false });

defineProps<TimelineTitleProps>();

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
