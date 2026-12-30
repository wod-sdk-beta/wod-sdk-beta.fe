<script lang="ts">
import { ScrollRegionAttribute, useScrollActivity } from '../../../foundation/dom';
import { useRootAttrs } from '../../../foundation/styles';
import { appShellContextKey } from './AppShellContext';
import { AppShellScroll } from './AppShellScroll';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the shell's primary column. */
export interface AppShellMainProps extends /* @vue-ignore */ NativeElementAttributes {
  /** Fades the idle scrollbar thumb, its track kept, where the region scrolls. Default `false`. */
  readonly hasAutoHideScrollbar?: boolean;
}
</script>

<script setup lang="ts">
import { computed, inject, useTemplateRef } from 'vue';

/** Renders the primary column into the `main` grid area, the skip link's target; a caller's own `id` wins. */
defineOptions({ name: 'AppShellMain', inheritAttrs: false });

defineSlots<{
  /** The page's content. */
  default?(): unknown;
}>();

const props = withDefaults(defineProps<AppShellMainProps>(), { hasAutoHideScrollbar: false });

const el = useTemplateRef<HTMLElement>('el');

/* Optional: a main region outside a shell keeps the document's scrolling. */
const context = inject(appShellContextKey, null);

const isRegion = computed(() => context?.scroll.value === AppShellScroll.Region);
const isAutoHiding = computed(() => isRegion.value && props.hasAutoHideScrollbar);
useScrollActivity(el, isAutoHiding);

/* The app router saves, restores and resets a marked region's scroll as it does the window's. */
const regionAttrs = computed(() => (isRegion.value ? { [ScrollRegionAttribute]: '' } : {}));

/* `overflow-y-scroll`: WebKit ignores `scrollbar-gutter`, so an `auto` region would narrow as its content grows. */
const { classes, rest } = useRootAttrs(() => [
  'flex flex-col [grid-area:main] focus:outline-hidden',
  isRegion.value && 'min-h-0 overflow-y-scroll overscroll-y-contain [scrollbar-gutter:stable]',
  isAutoHiding.value && 'scrollbar-auto-hide',
]);

defineExpose({ el });
</script>

<template>
  <main ref="el" id="app-shell-main" tabindex="-1" v-bind="{ ...regionAttrs, ...rest }" :class="classes">
    <slot />
  </main>
</template>
