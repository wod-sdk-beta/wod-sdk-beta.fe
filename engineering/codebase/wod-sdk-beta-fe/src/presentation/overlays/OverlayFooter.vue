<script lang="ts">
import type { NativeElementAttributes } from '../forms/NativeElementAttributes';

/** Defines props for the footer of a dialog panel. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface OverlayFooterProps extends /* @vue-ignore */ NativeElementAttributes {}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../foundation/styles';

/** Renders the action row of a dialog panel: stacked on a phone, at the end of the row from `sm` up. */
defineOptions({ name: 'OverlayFooter', inheritAttrs: false });

defineProps<OverlayFooterProps>();

defineSlots<{
  /** The main actions. */
  default(): unknown;

  /** The actions kept apart: at the start of the row, last in the phone's stack. */
  start?(): unknown;
}>();

const { classes, rest } = useRootAttrs(() => 'mt-6 flex shrink-0 flex-col-reverse gap-2 sm:flex-row sm:justify-end');
const el = useTemplateRef<HTMLDivElement>('el');

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes">
    <div v-if="$slots.start" class="flex flex-col-reverse gap-2 sm:me-auto sm:flex-row"><slot name="start" /></div>
    <slot />
  </div>
</template>
