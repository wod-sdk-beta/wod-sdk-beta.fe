<script lang="ts">
/** Defines props for the rule between two sections of a `CommandPaletteModal`. */
export type CommandPaletteModalSeparatorProps = Record<string, never>;
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { listboxSeparatorVariants } from '../../forms/listboxPicker/ListboxPicker.variants';

/** Renders a thin rule between two sections of the palette. */
defineOptions({ name: 'CommandPaletteModalSeparator', inheritAttrs: false });

const { classes, rest } = useRootAttrs(() => listboxSeparatorVariants());
const el = useTemplateRef<HTMLDivElement>('el');

defineExpose({ el });
</script>

<template>
  <div ref="el" role="separator" v-bind="rest" :class="classes" />
</template>
