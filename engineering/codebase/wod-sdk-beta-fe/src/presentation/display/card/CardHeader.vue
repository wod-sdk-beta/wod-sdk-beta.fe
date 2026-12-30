<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for `CardHeader`: the attributes of its `<div>`. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface CardHeaderProps extends /* @vue-ignore */ NativeElementAttributes {}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';

/** Renders the stacked header region of a `Card`: title above description. */
defineOptions({ name: 'CardHeader', inheritAttrs: false });

defineProps<CardHeaderProps>();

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
