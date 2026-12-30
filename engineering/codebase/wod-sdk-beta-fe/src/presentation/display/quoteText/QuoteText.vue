<script lang="ts">
import type { HTMLAttributes } from 'vue';

/** Defines props for a `QuoteText`: the attributes of a `<blockquote>`. */
export type QuoteTextProps = HTMLAttributes;
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';

/** Renders a block quote with a subtle start border and italic body text. */
defineOptions({ name: 'QuoteText', inheritAttrs: false });

defineSlots<{
  /** The quoted copy. */
  default(): unknown;
}>();

const { classes, rest } = useRootAttrs(() => 'border-s-4 border-border ps-4 italic text-muted-foreground');
const el = useTemplateRef<HTMLQuoteElement>('el');

defineExpose({ el });
</script>

<template>
  <blockquote ref="el" v-bind="rest" :class="classes"><slot /></blockquote>
</template>
