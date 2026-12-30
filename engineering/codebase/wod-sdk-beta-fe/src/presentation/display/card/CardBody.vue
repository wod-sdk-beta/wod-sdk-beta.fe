<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for `CardBody`: the attributes of its `<div>`. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface CardBodyProps extends /* @vue-ignore */ NativeElementAttributes {}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';

/** Renders the main content region of a `Card`, padded to match its header and footer. */
defineOptions({ name: 'CardBody', inheritAttrs: false });

defineProps<CardBodyProps>();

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
