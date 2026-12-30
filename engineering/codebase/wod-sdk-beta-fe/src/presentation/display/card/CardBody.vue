<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';

/** Renders the main content region of a `Card`, padded to match its header and footer. */
defineOptions({ name: 'CardBody', inheritAttrs: false });

defineSlots<{
  /** The body content. */
  default(): unknown;
}>();

const { classes, rest } = useRootAttrs(() => 'p-4 pt-2');
const el = useTemplateRef<HTMLDivElement>('el');

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes"><slot /></div>
</template>
