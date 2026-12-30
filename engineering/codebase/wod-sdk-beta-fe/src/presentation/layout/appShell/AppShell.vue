<script lang="ts">
import { Breakpoint, TailwindBreakpoints, useMediaQuery } from '../../../foundation/device';
import { CssExtensions, Orientation, useRootAttrs, type SizeValue } from '../../../foundation/styles';
import { AppShellScroll } from './AppShellScroll';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the top-level page frame. */
export interface AppShellProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The sidebar column width: a CSS length, or a number of pixels. Default `240px`. */
  readonly sidebarWidth?: SizeValue;

  /** The aside rail width: a CSS length, or a number of pixels. Default `280px`. */
  readonly asideWidth?: SizeValue;

  /** The sidebar collapses below this breakpoint. Default `lg`. */
  readonly sidebarBreakpoint?: Breakpoint;

  /** The aside hides below this breakpoint. Default `xl`. */
  readonly asideBreakpoint?: Breakpoint;

  /** Whether the sidebar is a drawer; `true` at any width. Default follows `sidebarBreakpoint`. */
  readonly isSidebarCollapsed?: boolean;

  /** The mobile-sidebar open state, controlled. The `v-model:sidebarOpen` binding target. */
  readonly sidebarOpen?: boolean;

  /** The initial mobile-sidebar state when uncontrolled. Default `false`. */
  readonly defaultSidebarOpen?: boolean;

  /** What scrolls: the main region, or the page for a long public one with a closing footer. Default `region`. */
  readonly scroll?: AppShellScroll;

  /** Where the navigation sits. Default `vertical` with an `AppShellSidebar` among the children, else `horizontal`. */
  readonly navigation?: Orientation;

  /** The skip link's text. Default `"Skip to content"`, localized. */
  readonly skipToContentLabel?: string;
}
</script>

<script setup lang="ts">
import { computed, Fragment, normalizeStyle, provide, shallowRef, useAttrs, useSlots, useTemplateRef } from 'vue';
import type { VNode } from 'vue';
import { useLocale } from '../../../foundation/i18n';
import { useControlled } from '../../../foundation/state';
import { appShellContextKey } from './AppShellContext';

/** Renders the top-level page frame: a grid of header, sidebar, main region and footer. */
defineOptions({ name: 'AppShell', inheritAttrs: false });

defineSlots<{
  /** The shell's regions. */
  default(): unknown;
}>();

/* The two `undefined` booleans hold their axes open: Vue would cast an absent one to `false`. */
const props = withDefaults(defineProps<AppShellProps>(), {
  sidebarWidth: '240px',
  asideWidth: '280px',
  sidebarBreakpoint: Breakpoint.Lg,
  asideBreakpoint: Breakpoint.Xl,
  isSidebarCollapsed: undefined,
  sidebarOpen: undefined,
  defaultSidebarOpen: false,
  scroll: AppShellScroll.Region,
  navigation: undefined,
  skipToContentLabel: undefined,
});

const emit = defineEmits<{
  /** Fires when the mobile sidebar opens or closes; the `v-model:sidebarOpen` half. */
  'update:sidebarOpen': [open: boolean];
}>();

const attrs = useAttrs();
const slots = useSlots();
const locale = useLocale();
const el = useTemplateRef<HTMLDivElement>('el');

const { value: isSidebarOpen, setValue: setSidebarOpen } = useControlled<boolean>({
  controlled: () => props.sidebarOpen,
  default: () => props.defaultSidebarOpen,
  onChange: (open) => emit('update:sidebarOpen', open),
});

const isSidebarWide = useMediaQuery(() => `(min-width: ${TailwindBreakpoints[props.sidebarBreakpoint]}px)`);
const isAsideWide = useMediaQuery(() => `(min-width: ${TailwindBreakpoints[props.asideBreakpoint]}px)`);

const isSidebarCollapsed = computed(() => props.isSidebarCollapsed ?? !isSidebarWide.value);

/** The height the mounted `AppShellHeader` reports. */
const headerHeight = shallowRef<string | null>(null);

const sidebarWidth = computed(() => CssExtensions.toCss(props.sidebarWidth));

provide(appShellContextKey, {
  sidebarWidth,
  asideWidth: computed(() => CssExtensions.toCss(props.asideWidth)),
  sidebarBreakpoint: computed(() => props.sidebarBreakpoint),
  isSidebarOpen,
  setSidebarOpen,
  isSidebarCollapsed,
  isAsideHidden: computed(() => !isAsideWide.value),
  scroll: computed(() => props.scroll),
  setHeaderHeight: (height) => {
    headerHeight.value = height;
  },
});

/* Read while rendering, so the slot call is tracked and the server lays out the grid the client hydrates. */
const navigation = computed<Orientation>(
  () => props.navigation ?? (hasSidebar(slots.default?.() ?? []) ? Orientation.Vertical : Orientation.Horizontal),
);

/* `minmax(0, 1fr)`: a bare `1fr` keeps an `auto` minimum, so a wide header nav would widen the whole shell. */
const gridTemplate = computed(() =>
  isSidebarCollapsed.value || navigation.value === Orientation.Horizontal
    ? `'header' auto 'main' 1fr 'footer' auto / minmax(0, 1fr)`
    : `'header header' auto 'sidebar main' 1fr 'sidebar footer' auto / ${sidebarWidth.value} minmax(0, 1fr)`,
);

/* A region shell owns the viewport: its rows fill the window and only the main region scrolls. */
const { classes, rest } = useRootAttrs(
  () => [
    'grid bg-background text-foreground',
    props.scroll === AppShellScroll.Region ? 'h-dvh overflow-hidden' : 'min-h-svh',
  ],
  ['style'],
);

/** The grid and the header height, normalized first so a caller's `style` wins per property. */
const rootStyle = computed(() =>
  normalizeStyle([
    { gridTemplate: gridTemplate.value },
    headerHeight.value !== null && { '--shell-header-height': headerHeight.value },
    attrs.style,
  ]),
);

/** Moves the focus to the main region, whose own `id` the link's address may not name. */
function skipToMain(): void {
  el.value?.querySelector<HTMLElement>('main')?.focus();
}

/** Checks whether the rendered children include an `AppShellSidebar`, looking through fragments and `v-for` lists. */
function hasSidebar(nodes: ReadonlyArray<unknown>): boolean {
  return nodes.some((node) => {
    const vnode = node as VNode;
    if ((vnode?.type as { name?: string } | undefined)?.name === 'AppShellSidebar') return true;
    return vnode?.type === Fragment && Array.isArray(vnode.children) && hasSidebar(vnode.children);
  });
}

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :style="rootStyle" :class="classes">
    <a
      href="#app-shell-main"
      class="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-modal focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:shadow"
      @click="skipToMain"
    >
      {{ props.skipToContentLabel ?? locale.t('AppShell.skipToContent', undefined, 'Skip to content') }}
    </a>
    <slot />
  </div>
</template>
