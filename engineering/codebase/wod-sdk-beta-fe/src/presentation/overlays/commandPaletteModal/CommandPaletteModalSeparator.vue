<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the rule between two sections of a `CommandPaletteModal`. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface CommandPaletteModalSeparatorProps extends /* @vue-ignore */ NativeElementAttributes {}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { listboxSeparatorVariants } from '../../forms/listboxPicker/ListboxPicker.variants';

/** Renders a thin rule between two sections of the palette. */
defineOptions({ name: 'CommandPaletteModalSeparator', inheritAttrs: false });

defineProps<CommandPaletteModalSeparatorProps>();

const { classes, rest } = useRootAttrs(() => listboxSeparatorVariants());
const el = useTemplateRef<HTMLDivElement>('el');

defineExpose({ el });
</script>

<template>
  <div ref="el" role="separator" v-bind="rest" :class="classes" />
</template>
