<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the notice of a search without a match. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface CommandPaletteModalEmptyProps extends /* @vue-ignore */ NativeElementAttributes {}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { listboxEmptyVariants } from '../../forms/listboxPicker/ListboxPicker.variants';
import { useCommandPaletteContext } from './CommandPaletteModalContext';

/** Renders a notice, announced politely, while the search matches no item. */
defineOptions({ name: 'CommandPaletteModalEmpty', inheritAttrs: false });

defineProps<CommandPaletteModalEmptyProps>();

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
