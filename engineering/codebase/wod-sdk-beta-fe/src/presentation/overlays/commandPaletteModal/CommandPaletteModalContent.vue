<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the panel of a `CommandPaletteModal`. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface CommandPaletteModalContentProps extends /* @vue-ignore */ NativeElementAttributes {}
</script>

<script setup lang="ts">
import { useRootAttrs } from '../../../foundation/styles';
import { ModalContent } from '../modal';

/** Renders the palette's panel, which its parts fill edge to edge. */
defineOptions({ name: 'CommandPaletteModalContent', inheritAttrs: false });

defineProps<CommandPaletteModalContentProps>();

/** The `CommandPaletteModalInput` and the `CommandPaletteModalList`. */
defineSlots<{ default(): unknown }>();

const { classes, rest } = useRootAttrs(() => 'w-full max-w-xl gap-0 overflow-hidden p-0');
</script>

<template>
  <ModalContent v-bind="rest" :class="classes"><slot /></ModalContent>
</template>
