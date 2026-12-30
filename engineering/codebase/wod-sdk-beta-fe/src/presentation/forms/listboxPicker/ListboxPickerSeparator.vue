<script setup lang="ts">
import { listboxSeparatorVariants } from './ListboxPicker.variants';

/** Renders a rule between groups of rows, hidden from assistive technology. */
defineOptions({ name: 'ListboxPickerSeparator' });
</script>

<template>
  <div aria-hidden="true" :class="listboxSeparatorVariants()" />
</template>
