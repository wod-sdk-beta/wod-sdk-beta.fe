<script lang="ts">
import { useRootAttrs } from '../../../foundation/styles';
import { PinnedRailClass } from './AppShell.variants';
import { useAppShell } from './AppShellContext';
import { AppShellScroll } from './AppShellScroll';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Represents the prop surface of `AppShellAside`: content and attributes only. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface AppShellAsideProps extends /* @vue-ignore */ NativeElementAttributes {}
</script>

<script setup lang="ts">
import { computed, normalizeStyle, useAttrs, useTemplateRef } from 'vue';

/** Renders the rail at the end of `AppShellMain`, and nothing below `asideBreakpoint`. */
defineOptions({ name: 'AppShellAside', inheritAttrs: false });

defineProps<AppShellAsideProps>();

defineSlots<{
  /** The rail's content. */
  default?(): unknown;
}>();

const attrs = useAttrs();
const el = useTemplateRef<HTMLElement>('el');
const context = useAppShell();
const { isAsideHidden } = context;

/* In a region shell the main region scrolls under no header, so the rail pins to its top edge. */
const { classes, rest } = useRootAttrs(
  () => [
    'shrink-0 overflow-y-auto border-s border-border bg-card p-4',
    context.scroll.value === AppShellScroll.Region ? 'sticky top-0 max-h-full' : PinnedRailClass,
  ],
  ['style'],
);

/** The shell's aside width, normalized first so a caller's `style` wins per property. */
const asideStyle = computed(() => normalizeStyle([{ width: context.asideWidth.value }, attrs.style]));

defineExpose({ el });
</script>

<template>
  <aside v-if="!isAsideHidden" ref="el" v-bind="rest" :style="asideStyle" :class="classes">
    <slot />
  </aside>
</template>
