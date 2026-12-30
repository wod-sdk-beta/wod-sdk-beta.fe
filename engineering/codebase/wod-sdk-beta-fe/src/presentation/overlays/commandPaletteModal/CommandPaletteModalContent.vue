<script lang="ts">
/** Defines props for the panel of a `CommandPaletteModal`. */
export type CommandPaletteModalContentProps = Record<string, never>;
</script>

<script setup lang="ts">
import { useRootAttrs } from '../../../foundation/styles';
import { ModalContent } from '../modal';

/** Renders the palette's panel, which its parts fill edge to edge. */
defineOptions({ name: 'CommandPaletteModalContent', inheritAttrs: false });

/** The `CommandPaletteModalInput` and the `CommandPaletteModalList`. */
defineSlots<{ default(): unknown }>();

const { classes, rest } = useRootAttrs(() => 'w-full max-w-xl gap-0 overflow-hidden p-0');
</script>

<template>
  <ModalContent v-bind="rest" :class="classes"><slot /></ModalContent>
</template>
