<script lang="ts">
import type { CodeTextVariant } from './CodeText.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `CodeText`. */
export interface CodeTextProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The rendering mode. Default `inline`. */
  readonly variant?: CodeTextVariant;
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { codeVariants } from './CodeText.variants';

/** Renders inline or block code text in the mono face, without tokenizing it. */
defineOptions({ name: 'CodeText', inheritAttrs: false });

defineSlots<{
  /** The code text. */
  default(): unknown;
}>();

const props = defineProps<CodeTextProps>();

const { classes, rest } = useRootAttrs(() => codeVariants({ variant: props.variant }));
const el = useTemplateRef<HTMLElement>('el');

defineExpose({ el });
</script>

<template>
  <code ref="el" dir="ltr" v-bind="rest" :class="classes"><slot /></code>
</template>
