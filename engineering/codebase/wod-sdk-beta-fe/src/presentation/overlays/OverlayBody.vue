<script lang="ts">
import type { NativeElementAttributes } from '../forms/NativeElementAttributes';

/** Defines props for the body of a dialog panel. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface OverlayBodyProps extends /* @vue-ignore */ NativeElementAttributes {}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../foundation/styles';

/** Renders the content of a dialog panel, the part that scrolls when the panel is full. */
defineOptions({ name: 'OverlayBody', inheritAttrs: false });

defineProps<OverlayBodyProps>();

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
