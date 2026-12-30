<script lang="ts">
import type { HTMLAttributes } from 'vue';

/** Defines the props of `VisuallyHidden`. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface VisuallyHiddenProps extends /* @vue-ignore */ Omit<HTMLAttributes, 'class' | 'style'> {}
</script>

<script setup lang="ts">
import { useRootAttrs } from '../../styles/hooks/UseRootAttrs';

/** Hides the slot visually while screen readers still read it; a caller's `class` merges through `cn`. */
defineOptions({ name: 'VisuallyHidden', inheritAttrs: false });

defineProps<VisuallyHiddenProps>();

defineSlots<{
  /** The content announced to screen readers but hidden from view. */
  default(): unknown;
}>();

const { classes, rest } = useRootAttrs(() => [
  'absolute h-px w-px overflow-hidden whitespace-nowrap border-0 p-0',
  'm-[-1px] [clip:rect(0_0_0_0)] [clip-path:inset(50%)]',
]);
</script>

<template>
  <span v-bind="rest" :class="classes"><slot /></span>
</template>
