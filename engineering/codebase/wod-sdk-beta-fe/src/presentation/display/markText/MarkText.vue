<script lang="ts">
import type { HTMLAttributes } from 'vue';

/** Defines props for a `MarkText`: the attributes of a `<mark>`. */
export type MarkTextProps = HTMLAttributes;
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';

/** Renders a semantic `<mark>` tint over text, such as a search match or a mention. */
defineOptions({ name: 'MarkText', inheritAttrs: false });

defineSlots<{
  /** The highlighted text. */
  default(): unknown;
}>();

const { classes, rest } = useRootAttrs(() => 'rounded-sm bg-warning-soft px-0.5 text-warning-soft-foreground');
const el = useTemplateRef<HTMLElement>('el');

defineExpose({ el });
</script>

<template>
  <mark ref="el" v-bind="rest" :class="classes"><slot /></mark>
</template>
