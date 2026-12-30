<script lang="ts">
/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- exported name; attributes fall through. */
export interface TimelineDescriptionProps {}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';

/** Renders the supporting copy under a `TimelineTitle`, at muted body scale. */
defineOptions({ name: 'TimelineDescription', inheritAttrs: false });

defineSlots<{
  /** The description copy. */
  default(): unknown;
}>();

const { classes, rest } = useRootAttrs(() => 'text-xs text-muted-foreground');
const el = useTemplateRef<HTMLParagraphElement>('el');

defineExpose({ el });
</script>

<template>
  <p ref="el" v-bind="rest" :class="classes"><slot /></p>
</template>
