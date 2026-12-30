<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for `CardFooter`: the attributes of its `<div>`. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface CardFooterProps extends /* @vue-ignore */ NativeElementAttributes {}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';

/** Renders the bordered action row at the bottom of a `Card`. */
defineOptions({ name: 'CardFooter', inheritAttrs: false });

defineProps<CardFooterProps>();

defineSlots<{
  /** The footer content. */
  default(): unknown;
}>();

const { classes, rest } = useRootAttrs(() => 'flex items-center gap-2 border-t border-border p-4');
const el = useTemplateRef<HTMLDivElement>('el');

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes"><slot /></div>
</template>
