<script lang="ts">
import type { NativeBlockquoteAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `QuoteText`: the attributes of a `<blockquote>`. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface QuoteTextProps extends /* @vue-ignore */ NativeBlockquoteAttributes {}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';

/** Renders a block quote with a subtle start border and italic body text. */
defineOptions({ name: 'QuoteText', inheritAttrs: false });

defineProps<QuoteTextProps>();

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
