<script lang="ts">
/** Defines props for the body of a dialog panel. */
export type OverlayBodyProps = Record<string, never>;
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../foundation/styles';

/** Renders the content of a dialog panel, the part that scrolls when the panel is full. */
defineOptions({ name: 'OverlayBody', inheritAttrs: false });

/** The body content. */
defineSlots<{ default(): unknown }>();

// The inline padding keeps focus rings inside the scroll clip.
const { classes, rest } = useRootAttrs(() => '-mx-1 min-h-0 flex-1 overflow-y-auto px-1 text-sm text-foreground');
const el = useTemplateRef<HTMLDivElement>('el');

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes"><slot /></div>
</template>
