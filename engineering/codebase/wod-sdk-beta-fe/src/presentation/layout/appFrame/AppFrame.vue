<script lang="ts">
import type { HTMLAttributes } from 'vue';
import { Breakpoint } from '../../../foundation/device';
import { dataAttr } from '../../../foundation/dom';
import {
  Align,
  cn,
  Orientation,
  Padding,
  Shape,
  Size,
  SurfaceVariant,
  Tone,
  useRootAttrs,
  type SizeValue,
} from '../../../foundation/styles';
import { ButtonVariant } from '../../actions/button/Button.variants';
import type { AccountMenuProps } from '../../nav/accountMenu/AccountMenu.vue';
import type { AppSwitcherItem, AppSwitcherMenuProps } from '../../nav/appSwitcherMenu/AppSwitcherMenu.vue';
import type { BreadcrumbItem } from '../../nav/breadcrumb/Breadcrumb.vue';
import { AppShellHeaderHeight } from '../appShell/AppShellHeader.vue';
import type { ContainerLayoutSize } from '../containerLayout/ContainerLayout.variants';
import { NavbarVariant } from '../navbar/Navbar.variants';
import {
  BarClass,
  EdgeClass,
  HiddenBarClass,
  HideableBarClass,
  LockedColumnClass,
  LockedEndClass,
  LockedMainClass,
  SidebarMotionClass,
  type AppFrameVariant,
} from './AppFrame.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines how wide an `AppFrame` lets its page run. */
export const AppFrameContentWidth = {
  /** Refers to the shared page column: the frame's gutter, capped at `--frame-content-max` and centred. */
  Default: 'default',
  /** Refers to a page that fills the main region edge to edge, such as an editor, a canvas or a map. */
  Full: 'full',
} as const;

export type AppFrameContentWidth = (typeof AppFrameContentWidth)[keyof typeof AppFrameContentWidth];

/** Defines who is signed in and what the account menu offers; the frame binds the omitted props itself. */
export type AppFrameAccount = Omit<AccountMenuProps, 'open' | 'defaultOpen' | 'locale' | 'organization'>;

/** Defines the app switcher's own strings and breakpoint, passed through to `AppSwitcherMenu`. */
export type AppFrameSwitcher = Pick<
  AppSwitcherMenuProps,
  'title' | 'sitesLabel' | 'closeLabel' | 'newTabLabel' | 'triggerLabel' | 'breakpoint'
>;

/** Defines props for the frame every app renders its places inside. */
export interface AppFrameProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The version this tab loaded, shown beside the brand: `0.15.4`, `0.15.4+abc1234` or `dev`. Omitted, no badge. */
  readonly version?: string;

  /** The version the host serves now, from `useRunningVersion`; when it differs the badge offers a reload. */
  readonly runningVersion?: string | null;

  /** Brings the tab up to the newer release, in place of the page reload. Bind it as `@reload`. */
  readonly onReload?: () => unknown;

  /** The trail to the current place, the last item the place itself. Empty or omitted, the bar shows none. */
  readonly trail?: ReadonlyArray<BreadcrumbItem | string>;

  /** The trail landmark's accessible name. Default `"Breadcrumb"`, localized. */
  readonly trailLabel?: string;

  /** Opens an in-app trail link (an `href` starting with `/`) on a plain click. Bind it as `@navigate`. */
  readonly onNavigate?: (href: string, event: MouseEvent) => unknown;

  /** The suite's apps and sites. Given, the brand becomes the app switcher; omitted, the `brand` slot stands alone. */
  readonly apps?: ReadonlyArray<AppSwitcherItem>;

  /** The key of this app among `apps`. */
  readonly currentApp?: string;

  /** The app name on the switcher. Default the current app's label. */
  readonly appLabel?: string;

  /** The switcher's second line: the suite or the organization. */
  readonly appSubtitle?: string;

  /** The switcher's own strings and breakpoint. */
  readonly appSwitcher?: AppFrameSwitcher;

  /** The account menu that ends the bar. Omitted, the bar ends with the `account` slot, or with nothing. */
  readonly account?: AppFrameAccount;

  /** The account menu's open state, controlled. The `v-model:accountOpen` binding target. */
  readonly accountOpen?: boolean;

  /** The current interface language. The `v-model:locale` binding target. */
  readonly locale?: string;

  /** The current organization's id. The `v-model:organization` binding target. */
  readonly organization?: string;

  /** Whether the frame has a sidebar. Default follows the `nav` slot; `false` drops the sidebar and its toggle. */
  readonly hasNavigation?: boolean;

  /** Whether the desktop sidebar is the icon rail, controlled. The `v-model:collapsed` binding target. */
  readonly collapsed?: boolean;

  /** Whether an uncontrolled desktop sidebar starts as the icon rail until the reader chooses. Default `false`. */
  readonly defaultCollapsed?: boolean;

  /** Where this browser remembers an uncontrolled collapse; read once. Default `wod.app-frame.sidebar-collapsed`. */
  readonly collapseStorageKey?: string;

  /** Whether the frame serves the phone layout. Default the provided device class, else a viewport below `md`. */
  readonly isPhone?: boolean;

  /** Whether the phone layout's bar hides while the reader scrolls a tall page down. Default `true`. */
  readonly canHideBarOnScroll?: boolean;

  /** How wide the page runs. Default `default`. */
  readonly contentWidth?: AppFrameContentWidth;

  /** The page column's cap: a container step or a CSS length (number = px). Default `--frame-content-max`. */
  readonly contentMaxWidth?: ContainerLayoutSize | SizeValue;

  /** Extra classes on the bar. */
  readonly barClass?: HTMLAttributes['class'];

  /** Extra classes on the sidebar. */
  readonly sidebarClass?: HTMLAttributes['class'];

  /** Extra classes on the scrolling main region. */
  readonly mainClass?: HTMLAttributes['class'];

  /** Extra classes on the page column; unused under `contentWidth="full"`, which renders none. */
  readonly contentClass?: HTMLAttributes['class'];

  /** The chrome's surface. Default `glass`. */
  readonly variant?: AppFrameVariant;

  /** The toggle's name while the desktop sidebar is open. Default `"Collapse sidebar"`, localized. */
  readonly collapseLabel?: string;

  /** The toggle's name while the desktop sidebar is the rail. Default `"Expand sidebar"`, localized. */
  readonly expandLabel?: string;

  /** The toggle's name where it opens the navigation drawer. Default `"Open navigation"`, localized. */
  readonly openNavigationLabel?: string;

  /** The navigation drawer's accessible title. Default `"Navigation"`, localized. */
  readonly navigationLabel?: string;

  /** The version badge's tooltip; `{version}` is the shown version. Default `"Version {version}"`, localized. */
  readonly versionLabel?: string;

  /** The stale version badge's name; `{version}` is the loaded release, `{running}` the served one. Localized. */
  readonly versionUpdateLabel?: string;

  /** The skip link's text. Default `"Skip to content"`, localized. */
  readonly skipToContentLabel?: string;
}

/** Defines what the `brand` slot receives. */
export interface AppFrameBrandSlotProps {
  /** Whether only the mark fits: above the icon rail and in a phone's bar. */
  readonly isRail: boolean;
}

/** Defines what the `nav` slot receives. */
export interface AppFrameNavSlotProps {
  /** Whether the navigation is the icon rail; `false` in the open sidebar and in the drawer. */
  readonly isRail: boolean;

  /** Closes the navigation drawer. A click on any link inside the slot already does. */
  readonly close: () => void;
}

/** @internal The default slot of the collapse choice in `localStorage`. */
const DefaultCollapseStorageKey = 'wod.app-frame.sidebar-collapsed';
</script>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, shallowRef, useTemplateRef } from 'vue';
import { PanelLeft } from 'lucide-vue-next';
import { useHideOnScroll } from '../../../foundation/dom';
import { Icon } from '../../../foundation/icons';
import { useLocaleDefaults } from '../../../foundation/i18n';
import Button from '../../actions/button/Button.vue';
import AccountMenu from '../../nav/accountMenu/AccountMenu.vue';
import Breadcrumb from '../../nav/breadcrumb/Breadcrumb.vue';
import Drawer from '../../overlays/drawer/Drawer.vue';
import DrawerContent from '../../overlays/drawer/DrawerContent.vue';
import OverlayTitle from '../../overlays/OverlayTitle.vue';
import AppShell from '../appShell/AppShell.vue';
import AppShellContent from '../appShell/AppShellContent.vue';
import AppShellHeader from '../appShell/AppShellHeader.vue';
import AppShellMain from '../appShell/AppShellMain.vue';
import AppShellSidebar from '../appShell/AppShellSidebar.vue';
import AppFrameBrand from './AppFrameBrand.vue';
import AppFrameNavigation from './AppFrameNavigation.vue';
import { provideAppFramePage } from './AppFramePageContext';
import { useAppFrameLayout } from './UseAppFrameLayout';

/** Renders the frame every app shares: the bar, the sidebar that folds to an icon rail, and the page column. */
defineOptions({ name: 'AppFrame', inheritAttrs: false });

const slots = defineSlots<{
  /** The page. */
  default?(): unknown;

  /** The brand: a home link around the wordmark, or the mark where `isRail`. With `apps`, the switcher's mark. */
  brand?(props: AppFrameBrandSlotProps): unknown;

  /** The sidebar's navigation, a `SidebarMenu` bound to `isRail`. Omitted, the frame has no sidebar. */
  nav?(props: AppFrameNavSlotProps): unknown;

  /** What stands at the sidebar's foot, under a hairline, such as a home or a help link. */
  navFooter?(props: Pick<AppFrameNavSlotProps, 'isRail'>): unknown;

  /** Controls between the toggle and the trail. */
  barStart?(): unknown;

  /** Replaces the trail, with a portal target or a trail that carries a page's actions. */
  trail?(): unknown;

  /** The app's own bar controls, before the account menu. */
  barEnd?(): unknown;

  /** Replaces the account menu. */
  account?(): unknown;

  /** The account-level destinations inside the account menu, as `MenuItem` rows. */
  accountItems?(): unknown;

  /** A phone's bottom bar, below `md`. Given, a phone has no drawer and the toggle hides there. */
  phoneNav?(): unknown;

  /** What stands above every page, such as a notice or a connection banner. */
  notice?(): unknown;
}>();

/* The `undefined` booleans hold their axes open: Vue would cast an absent one to `false`. */
const componentProps = withDefaults(defineProps<AppFrameProps>(), {
  version: undefined,
  runningVersion: undefined,
  onReload: undefined,
  trail: () => [],
  trailLabel: undefined,
  onNavigate: undefined,
  apps: undefined,
  currentApp: undefined,
  appLabel: undefined,
  appSubtitle: undefined,
  appSwitcher: undefined,
  account: undefined,
  accountOpen: undefined,
  locale: undefined,
  organization: undefined,
  hasNavigation: undefined,
  collapsed: undefined,
  defaultCollapsed: false,
  collapseStorageKey: DefaultCollapseStorageKey,
  isPhone: undefined,
  canHideBarOnScroll: true,
  contentWidth: AppFrameContentWidth.Default,
  contentMaxWidth: undefined,
  barClass: undefined,
  sidebarClass: undefined,
  mainClass: undefined,
  contentClass: undefined,
  variant: NavbarVariant.Glass,
  versionLabel: undefined,
  versionUpdateLabel: undefined,
  skipToContentLabel: undefined,
});

const props = useLocaleDefaults(componentProps, 'AppFrame', {
  collapseLabel: 'Collapse sidebar',
  expandLabel: 'Expand sidebar',
  openNavigationLabel: 'Open navigation',
  navigationLabel: 'Navigation',
});

const emit = defineEmits<{
  /** Fires when the account menu opens or closes; the `v-model:accountOpen` half. */
  'update:accountOpen': [open: boolean];

  /** Fires when the reader picks another interface language; the `v-model:locale` half. */
  'update:locale': [locale: string];

  /** Fires when the reader picks another organization; the `v-model:organization` half. */
  'update:organization': [organization: string];

  /** Fires when the reader collapses or expands the desktop sidebar; the `v-model:collapsed` half. */
  'update:collapsed': [isCollapsed: boolean];
}>();

const shell = useTemplateRef<InstanceType<typeof AppShell>>('shell');
const header = useTemplateRef<InstanceType<typeof AppShellHeader>>('header');
const main = useTemplateRef<InstanceType<typeof AppShellMain>>('main');

/* `isPhoneLayout`, not `isPhone`: a setup const of the prop's name would shadow it in the template. */
const {
  isPhone: isPhoneLayout,
  isTablet,
  isDesktop,
  hasSidebar,
  hasPhoneNav,
  hasToggle,
  isRail,
  isCollapsed,
  isDrawerOpen,
  toggleSidebar,
  closeNavigation,
} = useAppFrameLayout(componentProps, (next) => emit('update:collapsed', next));

const isPageLocked = provideAppFramePage(isPhoneLayout, () =>
  props.contentWidth === AppFrameContentWidth.Default ? LockedEndClass : undefined,
);

/** Whether the first paint is over, which arms the transitions, so what settles on mount does not animate. */
const isReady = shallowRef(false);
let readyFrame = 0;

const { classes, rest } = useRootAttrs(() => [
  'surface-ambient',
  isReady.value && SidebarMotionClass,
  'print:block print:h-auto print:overflow-visible',
]);

/** The frame's root element. */
const el = computed(() => shell.value?.el ?? null);

/** The scrolling main region. */
const mainEl = computed(() => main.value?.el ?? null);

/** Whether the bar can hide: in the phone layout only, unless the app opts out. */
const isBarHideable = computed(() => props.canHideBarOnScroll && isPhoneLayout.value);

const { isHidden, reveal: revealBar } = useHideOnScroll(mainEl, () => header.value?.el, { isEnabled: isBarHideable });

/** Whether the phone bar is hidden now. */
const isBarHidden = computed(() => isBarHideable.value && isHidden.value);

const barClasses = computed(() => [
  BarClass,
  isBarHideable.value && HideableBarClass,
  isBarHidden.value && HiddenBarClass,
  props.barClass,
]);

const edgeClass = computed(() => EdgeClass[props.variant]);

const sidebarWidth = computed(() => (isRail.value ? 'var(--frame-rail-width)' : 'var(--frame-sidebar-width)'));
const navigation = computed(() => (hasSidebar.value ? Orientation.Vertical : Orientation.Horizontal));

const toggleLabel = computed(() => {
  if (!isDesktop.value) return props.openNavigationLabel;
  return isCollapsed.value ? props.expandLabel : props.collapseLabel;
});

/* A glass frame's menus float over the page, so they take the theme's menu glass unless the caller chose. */
const menuVariant = computed(() => (props.variant === NavbarVariant.Glass ? SurfaceVariant.GlassMenu : undefined));
const accountProps = computed(() => ({ variant: menuVariant.value, ...props.account }));

const brandProps = computed(() => ({
  isReady: isReady.value,
  edgeClass: edgeClass.value,
  apps: props.apps,
  currentApp: props.currentApp,
  appLabel: props.appLabel,
  appSubtitle: props.appSubtitle,
  switcher: { variant: menuVariant.value, ...props.appSwitcher },
  version: props.version,
  runningVersion: props.runningVersion,
  versionLabel: props.versionLabel,
  versionUpdateLabel: props.versionUpdateLabel,
}));

/** The trail's items; a plain label becomes an item without a link. */
const trailItems = computed<Array<BreadcrumbItem>>(() =>
  props.trail.map((item) => (typeof item === 'string' ? { label: item } : item)),
);

/* Bound only when given: an `aria-label` of `undefined` would strip the breadcrumb's own localized name. */
const trailAttrs = computed(() => (props.trailLabel === undefined ? {} : { 'aria-label': props.trailLabel }));

const mainClasses = computed(() =>
  cn('min-w-0 print:block print:overflow-visible', props.mainClass, isPageLocked.value && LockedMainClass),
);

const columnClasses = computed(() =>
  cn('print:p-0 print:*:max-w-none', props.contentClass, isPageLocked.value && LockedColumnClass),
);

/* The first frame callback runs before the first paint, the second after it. */
onMounted(() => {
  readyFrame = requestAnimationFrame(() => {
    readyFrame = requestAnimationFrame(() => {
      isReady.value = true;
    });
  });
});
onUnmounted(() => cancelAnimationFrame(readyFrame));

function reload(): void {
  if (props.onReload) props.onReload();
  else window.location.reload();
}

/** Returns the main region to its top and brings the bar back, for a router that does not reset a region's scroll. */
function scrollToTop(): void {
  mainEl.value?.scrollTo?.({ top: 0 });
  revealBar();
}

defineExpose({ el, mainEl, isRail, isCollapsed, isBarHidden, toggleSidebar, closeNavigation, scrollToTop, revealBar });
</script>

<template>
  <AppShell
    ref="shell"
    data-app-frame
    :data-rail="dataAttr(isRail)"
    :data-ready="dataAttr(isReady)"
    :style="{ '--frame-sidebar-size': sidebarWidth }"
    v-bind="rest"
    :class="classes"
    :sidebar-breakpoint="Breakpoint.Md"
    :is-sidebar-collapsed="isPhoneLayout"
    sidebar-width="var(--frame-sidebar-size)"
    :navigation="navigation"
    :sidebar-open="isPhoneLayout && isDrawerOpen"
    :skip-to-content-label="props.skipToContentLabel"
    @update:sidebar-open="isDrawerOpen = $event"
  >
    <AppShellHeader
      ref="header"
      :height="AppShellHeaderHeight.Md"
      :variant="props.variant"
      :class="barClasses"
      :data-bar-hidden="dataAttr(isBarHidden)"
      data-app-frame-bar
    >
      <div class="flex h-full w-full min-w-0 items-stretch">
        <!-- From tablets up the brand sits above the sidebar, as wide as it, divided from the bar by a hairline. -->
        <AppFrameBrand
          v-if="hasSidebar && !isPhoneLayout"
          v-bind="brandProps"
          is-above-sidebar
          :is-rail="isRail"
          @reload="reload"
        >
          <template v-if="slots.brand" #default="brand"><slot name="brand" :is-rail="brand.isRail" /></template>
        </AppFrameBrand>
        <div class="flex min-w-0 flex-1 items-center gap-2 px-3 sm:gap-3 sm:px-4 lg:px-6" data-app-frame-row>
          <!-- A phone's bar, and a frame without a sidebar, carry the brand inline. -->
          <AppFrameBrand
            v-if="!hasSidebar || isPhoneLayout"
            v-bind="brandProps"
            :is-rail="isPhoneLayout"
            @reload="reload"
          >
            <template v-if="slots.brand" #default="brand"><slot name="brand" :is-rail="brand.isRail" /></template>
          </AppFrameBrand>
          <Button
            v-if="hasToggle"
            :variant="ButtonVariant.Ghost"
            :tone="Tone.Neutral"
            :size="Size.Md"
            :shape="Shape.Square"
            class="shrink-0"
            data-app-frame-toggle
            :aria-label="toggleLabel"
            :aria-expanded="isDesktop ? !isCollapsed : isDrawerOpen"
            :title="toggleLabel"
            @click="toggleSidebar"
          >
            <Icon :icon="PanelLeft" :size="18" />
          </Button>
          <slot name="barStart" />
          <slot name="trail">
            <Breadcrumb
              v-if="trailItems.length > 0"
              :items="trailItems"
              is-single-line
              :on-navigate="props.onNavigate"
              v-bind="trailAttrs"
              class="flex-1"
            />
            <span v-else class="flex-1" />
          </slot>
          <slot name="barEnd" />
          <slot name="account">
            <AccountMenu
              v-if="props.account"
              v-bind="accountProps"
              :open="props.accountOpen"
              :locale="props.locale"
              :organization="props.organization"
              class="shrink-0"
              @update:open="emit('update:accountOpen', $event)"
              @update:locale="emit('update:locale', $event)"
              @update:organization="emit('update:organization', $event)"
            >
              <template v-if="slots.accountItems" #items><slot name="accountItems" /></template>
            </AccountMenu>
          </slot>
        </div>
      </div>
    </AppShellHeader>
    <AppShellSidebar
      v-if="hasSidebar"
      :variant="props.variant"
      :drawer-label="props.navigationLabel"
      :class="[edgeClass, 'print:hidden', props.sidebarClass]"
    >
      <AppFrameNavigation :is-rail="isRail" :is-drawer="isPhoneLayout" :edge-class="edgeClass" @close="closeNavigation">
        <template #default="nav"><slot name="nav" :is-rail="nav.isRail" :close="nav.close" /></template>
        <template v-if="slots.navFooter" #footer="foot"><slot name="navFooter" :is-rail="foot.isRail" /></template>
      </AppFrameNavigation>
    </AppShellSidebar>
    <AppShellMain ref="main" :data-page-locked="dataAttr(isPageLocked)" :class="mainClasses">
      <AppShellContent
        v-if="props.contentWidth === AppFrameContentWidth.Default"
        :gutter="Padding.Lg"
        :max-width="props.contentMaxWidth ?? 'var(--frame-content-max)'"
        :class="columnClasses"
      >
        <slot name="notice" />
        <slot />
      </AppShellContent>
      <template v-else>
        <slot name="notice" />
        <slot />
      </template>
    </AppShellMain>
    <div v-if="hasPhoneNav && isPhoneLayout" class="z-sticky [grid-area:footer] print:hidden" data-app-frame-phone-nav>
      <slot name="phoneNav" />
    </div>
  </AppShell>
  <!-- A tablet keeps the rail beside the page; the full navigation opens over it. -->
  <Drawer v-if="hasSidebar && isTablet" :open="isDrawerOpen" :side="Align.Start" @update:open="isDrawerOpen = $event">
    <DrawerContent class="w-72 max-w-[80%]" :variant="menuVariant">
      <OverlayTitle class="sr-only">{{ props.navigationLabel }}</OverlayTitle>
      <AppFrameNavigation :is-rail="false" is-drawer :edge-class="edgeClass" @close="closeNavigation">
        <template #default="nav"><slot name="nav" :is-rail="nav.isRail" :close="nav.close" /></template>
        <template v-if="slots.navFooter" #footer="foot"><slot name="navFooter" :is-rail="foot.isRail" /></template>
      </AppFrameNavigation>
    </DrawerContent>
  </Drawer>
</template>
