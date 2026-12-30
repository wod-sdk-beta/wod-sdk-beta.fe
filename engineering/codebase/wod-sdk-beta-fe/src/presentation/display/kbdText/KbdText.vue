<script lang="ts">
import type { HTMLAttributes } from 'vue';

/** Defines props for a `KbdText`: the attributes of a `<kbd>`. */
export type KbdTextProps = HTMLAttributes;
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { KbdTextClass } from './KbdText.variants';

/** Renders one keyboard key as a `<kbd>`; chain several for a shortcut. */
defineOptions({ name: 'KbdText', inheritAttrs: false });

defineSlots<{
  /** The key's glyph. */
  default(): unknown;
}>();

const { classes, rest } = useRootAttrs(() => KbdTextClass);
const el = useTemplateRef<HTMLElement>('el');

defineExpose({ el });
</script>

<template>
  <kbd ref="el" v-bind="rest" :class="classes"><slot /></kbd>
</template>
