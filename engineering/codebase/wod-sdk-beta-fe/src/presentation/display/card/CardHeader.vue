<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';

/** Renders the stacked header region of a `Card`: title above description. */
defineOptions({ name: 'CardHeader', inheritAttrs: false });

defineSlots<{
  /** The header content. */
  default(): unknown;
}>();

const { classes, rest } = useRootAttrs(() => 'flex flex-col gap-1 p-4 pb-2');
const el = useTemplateRef<HTMLDivElement>('el');

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes"><slot /></div>
</template>
