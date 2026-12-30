<script lang="ts">
import type { NativeElementAttributes } from '../NativeElementAttributes';

/** Defines props for `ListboxPickerEmpty`: the attributes of its `<div>`. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface ListboxPickerEmptyProps extends /* @vue-ignore */ NativeElementAttributes {}
</script>

<script setup lang="ts">
import { useRootAttrs } from '../../../foundation/styles';
import { listboxEmptyVariants } from './ListboxPicker.variants';

/** Renders the text for no rows as a row the highlight skips, which assistive technology still reads. */
defineOptions({ name: 'ListboxPickerEmpty', inheritAttrs: false });

defineProps<ListboxPickerEmptyProps>();

defineSlots<{
  /** The text. */
  default(): unknown;
}>();

const { classes, rest } = useRootAttrs(() => listboxEmptyVariants());
</script>

<template>
  <div role="option" aria-disabled="true" :aria-selected="false" :class="classes" v-bind="rest"><slot /></div>
</template>
