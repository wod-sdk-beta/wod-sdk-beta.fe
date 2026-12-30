import { computed, inject, shallowRef, watch, type Ref, type WritableComputedRef } from 'vue';
import {
  Breakpoint,
  DeviceClass,
  DeviceClassKey,
  TailwindBreakpoints,
  useBreakpointBelow,
  useBreakpointUp,
} from '../../../foundation/device';
import { useHasSlot } from '../../../foundation/dom';
import { createPersistentRef } from '../../../foundation/storage';

/** @internal Defines the props that decide an `AppFrame`'s layout. */
export interface AppFrameLayoutProps {
  readonly isPhone?: boolean;
  readonly hasNavigation?: boolean;
  readonly collapsed?: boolean;
  readonly defaultCollapsed: boolean;
  readonly collapseStorageKey: string;
}

/** @internal Defines the layout an `AppFrame` serves and the calls that change it. */
export interface AppFrameLayout {
  /** Whether the frame serves the phone layout. */
  readonly isPhone: Readonly<Ref<boolean>>;

  /** Whether the frame serves the tablet layout: the rail beside the page, the full navigation in a drawer. */
  readonly isTablet: Readonly<Ref<boolean>>;

  /** Whether the frame serves the desktop layout, where the sidebar can collapse. */
  readonly isDesktop: Readonly<Ref<boolean>>;

  /** Whether the frame has a sidebar at all. */
  readonly hasSidebar: Readonly<Ref<boolean>>;

  /** Whether the app gave a phone its own bottom bar. */
  readonly hasPhoneNav: Readonly<Ref<boolean>>;

  /** Whether the bar shows the sidebar toggle. */
  readonly hasToggle: Readonly<Ref<boolean>>;

  /** Whether the sidebar shows as the icon rail: always on a tablet, by choice on a desktop. */
  readonly isRail: Readonly<Ref<boolean>>;

  /** The desktop sidebar's collapse. Writable: a new value is stored, unless the app controls it, and reported. */
  readonly isCollapsed: WritableComputedRef<boolean>;

  /** Whether the navigation drawer of a tablet or a phone is open. */
  readonly isDrawerOpen: Ref<boolean>;

  /** Collapses or expands the desktop sidebar; on a tablet or a phone it opens the drawer. */
  readonly toggleSidebar: () => void;

  /** Closes the navigation drawer. */
  readonly closeNavigation: () => void;
}

/** @internal Accepts only a stored boolean; anything else reads as the default. */
function decodeCollapsed(stored: unknown): boolean | undefined {
  return typeof stored === 'boolean' ? stored : undefined;
}

/**
 * @internal Decides which layout an `AppFrame` serves and holds the state of its navigation.
 * @param onCollapsedChange - Reports the desktop sidebar's collapse when the reader changes it.
 */
export function useAppFrameLayout(
  props: AppFrameLayoutProps,
  onCollapsedChange: (isCollapsed: boolean) => void,
): AppFrameLayout {
  /* The server and the first client render hold the mobile-first phone; mount reads the real viewport pre-paint. */
  const isViewportPhone = useBreakpointBelow(TailwindBreakpoints, Breakpoint.Md);
  const isViewportDesktop = useBreakpointUp(TailwindBreakpoints, Breakpoint.Lg);

  /* Injected with a `null` default: `useDeviceClass()` throws in an app that never calls `provideDeviceTargets`. */
  const providedClass = inject(DeviceClassKey, null);

  /* The stored choice is read as the ref is created, so a collapsed sidebar never animates in from the open one. */
  const storedCollapsed = createPersistentRef<boolean>(props.collapseStorageKey, props.defaultCollapsed, {
    decode: decodeCollapsed,
  });

  const isDrawerOpen = shallowRef(false);

  const hasNavSlot = useHasSlot('nav');
  const hasPhoneNav = useHasSlot('phoneNav');

  const isPhone = computed(
    () => props.isPhone ?? (isViewportPhone.value || providedClass?.effective.value === DeviceClass.Phone),
  );

  /* A forced phone is never also a desktop, however wide the viewport. */
  const isDesktop = computed(() => isViewportDesktop.value && !isPhone.value);
  const isTablet = computed(() => !isPhone.value && !isDesktop.value);

  const hasSidebar = computed(() => props.hasNavigation ?? hasNavSlot.value);

  /* A phone with a bottom bar already holds its navigation, so the toggle has nothing to open there. */
  const hasToggle = computed(() => hasSidebar.value && !(isPhone.value && hasPhoneNav.value));

  const isCollapsed = computed({
    get: () => props.collapsed ?? storedCollapsed.value,
    set: (next) => {
      if (next === isCollapsed.value) return;
      if (props.collapsed === undefined) storedCollapsed.value = next;
      onCollapsedChange(next);
    },
  });

  const isRail = computed(() => hasSidebar.value && !isPhone.value && (!isDesktop.value || isCollapsed.value));

  /* Growing to a desktop puts the sidebar back beside the page; a drawer left open would cover it. */
  watch(isDesktop, (desktop) => {
    if (desktop) closeNavigation();
  });

  function toggleSidebar(): void {
    if (isDesktop.value) isCollapsed.value = !isCollapsed.value;
    else isDrawerOpen.value = true;
  }

  function closeNavigation(): void {
    isDrawerOpen.value = false;
  }

  return {
    isPhone,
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
  };
}
