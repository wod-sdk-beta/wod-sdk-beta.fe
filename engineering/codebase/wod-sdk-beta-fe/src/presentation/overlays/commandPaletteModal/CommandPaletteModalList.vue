<script lang="ts">
/** Defines props for the list of a `CommandPaletteModal`. */
export type CommandPaletteModalListProps = Record<string, never>;
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { useCommandPaletteContext } from './CommandPaletteModalContext';

/** Renders the scrolling list of items the search field drives. */
defineOptions({ name: 'CommandPaletteModalList', inheritAttrs: false });

/** The groups and the items. */
defineSlots<{ default(): unknown }>();

const { listboxId, inputId } = useCommandPaletteContext();
const { classes, rest } = useRootAttrs(() => 'max-h-80 overflow-y-auto p-1');
const el = useTemplateRef<HTMLDivElement>('el');

defineExpose({ el });
</script>

<template>
  <div :id="listboxId" ref="el" role="listbox" :aria-labelledby="inputId" v-bind="rest" :class="classes"><slot /></div>
</template>
