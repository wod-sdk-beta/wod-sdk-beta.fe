<script lang="ts">
/** Defines props for the notice of a search without a match. */
export type CommandPaletteModalEmptyProps = Record<string, never>;
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { listboxEmptyVariants } from '../../forms/listboxPicker/ListboxPicker.variants';
import { useCommandPaletteContext } from './CommandPaletteModalContext';

/** Renders a notice, announced politely, while the search matches no item. */
defineOptions({ name: 'CommandPaletteModalEmpty', inheritAttrs: false });

/** The notice. */
defineSlots<{ default(): unknown }>();

const context = useCommandPaletteContext();
const { classes, rest } = useRootAttrs(() => listboxEmptyVariants());
const el = useTemplateRef<HTMLDivElement>('el');

const isEmpty = computed(() => !context.items.value.some((item) => context.isMatch(item.searchText)));

defineExpose({ el });
</script>

<template>
  <div v-if="isEmpty" ref="el" role="status" v-bind="rest" :class="classes"><slot /></div>
</template>
