<script lang="ts">
import { useRootAttrs } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Represents the prop surface of `AppShellFooter`: content and attributes only. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface AppShellFooterProps extends /* @vue-ignore */ NativeElementAttributes {}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';

/** Renders the shell's bottom bar into the `footer` grid area. */
defineOptions({ name: 'AppShellFooter', inheritAttrs: false });

defineProps<AppShellFooterProps>();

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
