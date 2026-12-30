<script setup lang="ts">
import { useRootAttrs } from '../../../foundation/styles';
import { listboxEmptyVariants } from './ListboxPicker.variants';

/** Renders the text for no rows as a row the highlight skips, which assistive technology still reads. */
defineOptions({ name: 'ListboxPickerEmpty', inheritAttrs: false });

defineSlots<{
  /** The text. */
  default(): unknown;
}>();

const { classes, rest } = useRootAttrs(() => listboxEmptyVariants());
</script>

<template>
  <div role="option" aria-disabled="true" :aria-selected="false" :class="classes" v-bind="rest"><slot /></div>
</template>
