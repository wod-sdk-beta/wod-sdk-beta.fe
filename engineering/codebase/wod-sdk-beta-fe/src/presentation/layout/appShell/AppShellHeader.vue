<script lang="ts">
import { useResizeObserver } from '../../../foundation/observers';
import { Size, useRootAttrs } from '../../../foundation/styles';
import { NavbarSurfaceClass, NavbarVariant } from '../navbar/Navbar.variants';
import { bannerHostKey } from '../navbar/NavbarContext';
import { HeaderHeightClass, HeaderHeightLength } from './AppShell.variants';
import { appShellContextKey } from './AppShellContext';
import { AppShellScroll } from './AppShellScroll';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines the height of an `AppShellHeader`. */
export const AppShellHeaderHeight = {
  /** Refers to a compact 3rem bar. */
  Sm: Size.Sm,
  /** Refers to the default 3.5rem bar. */
  Md: Size.Md,
  /** Refers to a tall 4rem bar. */
  Lg: Size.Lg,
  /** Refers to a bar that grows with wrapping content from the default height. */
  Auto: 'auto',
} as const;

export type AppShellHeaderHeight = (typeof AppShellHeaderHeight)[keyof typeof AppShellHeaderHeight];

/** Defines props for the shell's top bar. */
export interface AppShellHeaderProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The bar height. Default `md`; `auto` lets wrapped content grow the bar. */
  readonly height?: AppShellHeaderHeight;

  /** The surface: the card fill, the theme's glass (opaque where blur is unavailable) or none. Default `solid`. */
  readonly variant?: NavbarVariant;
}
</script>

<script setup lang="ts">
import { computed, inject, onScopeDispose, provide, shallowRef, useTemplateRef, watchEffect } from 'vue';

/** Renders the shell's sticky top bar, the page's banner, into the `header` grid area. */
defineOptions({ name: 'AppShellHeader', inheritAttrs: false });

defineSlots<{
  /** The bar's content; a `Navbar` in it renders a plain row, not a second banner. */
  default?(): unknown;
}>();

const props = withDefaults(defineProps<AppShellHeaderProps>(), {
  height: AppShellHeaderHeight.Md,
  variant: NavbarVariant.Solid,
});

const el = useTemplateRef<HTMLElement>('el');

provide(bannerHostKey, true);

/* Optional: a header outside a shell has no rails to tell its height to. */
const context = inject(appShellContextKey, null);

/** Whether rails pin under the bar: only while the page scrolls. */
const hasPinnedRails = computed(() => context?.scroll.value === AppShellScroll.Document);

/** The height an `auto` bar has now, as a CSS length. */
const measuredHeight = shallowRef<string | null>(null);

useResizeObserver(
  el,
  (entry) => {
    measuredHeight.value = `${entry.target.getBoundingClientRect().height}px`;
  },
  () => hasPinnedRails.value && props.height === AppShellHeaderHeight.Auto,
);

/** The bar's height, as the rails need it. */
const railOffset = computed(() => {
  if (!hasPinnedRails.value) return null;
  return props.height === AppShellHeaderHeight.Auto ? measuredHeight.value : HeaderHeightLength[props.height];
});

const { classes, rest } = useRootAttrs(() => [
  'sticky top-0 z-sticky flex items-center gap-3 border-b border-border px-4 [grid-area:header]',
  HeaderHeightClass[props.height],
  NavbarSurfaceClass[props.variant],
]);

/** Tells the shell the bar's height. */
watchEffect(() => context?.setHeaderHeight(railOffset.value));
onScopeDispose(() => context?.setHeaderHeight(null));

defineExpose({ el });
</script>

<template>
  <header ref="el" role="banner" v-bind="rest" :class="classes"><slot /></header>
</template>
