<script lang="ts">
import type { NativeElementAttributes } from '../NativeElementAttributes';

/** Defines props for `ListboxPickerSeparator`: the attributes of its `<div>`. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface ListboxPickerSeparatorProps extends /* @vue-ignore */ NativeElementAttributes {}
</script>

<script setup lang="ts">
import { listboxSeparatorVariants } from './ListboxPicker.variants';

/** Renders a rule between groups of rows, hidden from assistive technology. */
defineOptions({ name: 'ListboxPickerSeparator' });

defineProps<ListboxPickerSeparatorProps>();
</script>

<template>
  <div aria-hidden="true" :class="listboxSeparatorVariants()" />
</template>
