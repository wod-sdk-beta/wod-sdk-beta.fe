<script lang="ts">
/** Defines props for the header of a dialog panel. */
export type OverlayHeaderProps = Record<string, never>;
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../foundation/styles';

/** Renders the stacked title and description at the top of a dialog panel. */
defineOptions({ name: 'OverlayHeader', inheritAttrs: false });

/** The title and the description. */
defineSlots<{ default(): unknown }>();

const { classes, rest } = useRootAttrs(() => 'mb-4 flex shrink-0 flex-col gap-1.5');
const el = useTemplateRef<HTMLDivElement>('el');

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes"><slot /></div>
</template>
