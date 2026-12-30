<script lang="ts">
import { AriaAttribute } from '../../../foundation/dom';
import { Align, SurfaceVariant, useRootAttrs } from '../../../foundation/styles';
import { NavbarVariant, SidebarSurfaceClass } from '../navbar/Navbar.variants';
import { PinnedRailClass, SidebarShownClass } from './AppShell.variants';
import { useAppShell } from './AppShellContext';
import { AppShellScroll } from './AppShellScroll';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the shell's side navigation rail. */
export interface AppShellSidebarProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The surface: the card fill, the theme's sidebar glass (menu glass in the drawer) or none. Default `solid`. */
  readonly variant?: NavbarVariant;

  /** The drawer's accessible name below the breakpoint. Default the `aria-label`, else `"Navigation"`, localized. */
  readonly drawerLabel?: string;
}
</script>

<script setup lang="ts">
import { computed, useAttrs, useTemplateRef } from 'vue';
import { useLocale } from '../../../foundation/i18n';
import Drawer from '../../overlays/drawer/Drawer.vue';
import DrawerContent from '../../overlays/drawer/DrawerContent.vue';
import OverlayTitle from '../../overlays/OverlayTitle.vue';

/** Renders the side navigation: a rail in the `sidebar` grid area, a start-edge drawer below `sidebarBreakpoint`. */
defineOptions({ name: 'AppShellSidebar', inheritAttrs: false });

defineSlots<{
  /** The navigation, a `SidebarMenu` with its own landmark. */
  default?(): unknown;
}>();

const props = withDefaults(defineProps<AppShellSidebarProps>(), {
  variant: NavbarVariant.Solid,
  drawerLabel: undefined,
});

const attrs = useAttrs();
const locale = useLocale();
const el = useTemplateRef<HTMLElement>('el');
const context = useAppShell();
const { isSidebarCollapsed, isSidebarOpen, setSidebarOpen } = context;

/* The class lands on the rail, or on the box inside the drawer; the other attributes on the rail or the panel. */
const { classes, rest } = useRootAttrs(() =>
  isSidebarCollapsed.value
    ? 'flex h-full flex-col'
    : [
        'overflow-y-auto border-e border-border [grid-area:sidebar]',
        SidebarSurfaceClass[props.variant],
        context.scroll.value === AppShellScroll.Region ? 'min-h-0' : PinnedRailClass,
        SidebarShownClass[context.sidebarBreakpoint.value],
      ],
);

/* A glass sidebar's drawer floats over the page like a menu, so it takes the menu strength. */
const drawerVariant = computed(() => (props.variant === NavbarVariant.Glass ? SurfaceVariant.GlassMenu : undefined));

const drawerName = computed(
  () =>
    props.drawerLabel ??
    (attrs[AriaAttribute.Label] as string | undefined) ??
    locale.t('AppShellSidebar.drawerLabel', undefined, 'Navigation'),
);

defineExpose({
  /** The rail; `null` while the sidebar is a drawer. */
  el,
});
</script>

<template>
  <Drawer v-if="isSidebarCollapsed" :open="isSidebarOpen" :side="Align.Start" @update:open="setSidebarOpen">
    <DrawerContent v-bind="rest" class="w-72 max-w-[80%]" :variant="drawerVariant">
      <OverlayTitle class="sr-only">{{ drawerName }}</OverlayTitle>
      <div :class="classes"><slot /></div>
    </DrawerContent>
  </Drawer>

  <aside v-else ref="el" v-bind="rest" :class="classes">
    <div class="flex h-full w-full flex-col p-3"><slot /></div>
  </aside>
</template>
