<script lang="ts">
import { useRootAttrs } from '../../../foundation/styles';

/** Represents the prop surface of `AppShellFooter`: content and attributes only. */
export type AppShellFooterProps = Record<string, never>;
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';

/** Renders the shell's bottom bar into the `footer` grid area. */
defineOptions({ name: 'AppShellFooter', inheritAttrs: false });

defineSlots<{
  /** The footer's content. */
  default?(): unknown;
}>();

const el = useTemplateRef<HTMLElement>('el');

const { classes, rest } = useRootAttrs(
  () => 'border-t border-border bg-card px-4 py-3 text-sm text-muted-foreground [grid-area:footer]',
);

defineExpose({ el });
</script>

<template>
  <footer ref="el" role="contentinfo" v-bind="rest" :class="classes"><slot /></footer>
</template>
