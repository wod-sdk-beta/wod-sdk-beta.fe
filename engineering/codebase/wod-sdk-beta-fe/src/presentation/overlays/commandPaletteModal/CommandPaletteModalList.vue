<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the list of a `CommandPaletteModal`. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface CommandPaletteModalListProps extends /* @vue-ignore */ NativeElementAttributes {}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { useCommandPaletteContext } from './CommandPaletteModalContext';

/** Renders the scrolling list of items the search field drives. */
defineOptions({ name: 'CommandPaletteModalList', inheritAttrs: false });

defineProps<CommandPaletteModalListProps>();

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
