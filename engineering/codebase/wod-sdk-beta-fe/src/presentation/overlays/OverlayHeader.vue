<script lang="ts">
import type { NativeElementAttributes } from '../forms/NativeElementAttributes';

/** Defines props for the header of a dialog panel. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface OverlayHeaderProps extends /* @vue-ignore */ NativeElementAttributes {}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../foundation/styles';

/** Renders the stacked title and description at the top of a dialog panel. */
defineOptions({ name: 'OverlayHeader', inheritAttrs: false });

defineProps<OverlayHeaderProps>();

/** The title and the description. */
defineSlots<{ default(): unknown }>();

const { classes, rest } = useRootAttrs(() => 'mb-4 flex shrink-0 flex-col gap-1.5');
const el = useTemplateRef<HTMLDivElement>('el');

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes"><slot /></div>
</template>
