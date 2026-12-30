import { computed, provide, shallowRef, type InjectionKey, type Ref } from 'vue';

/** Defines what a frame offers the page that owns its scrolling (`LockedHeadLayout`). */
export interface AppFramePageContext {
  /** Whether a page is registered and the frame serves the tablet or desktop layout. */
  readonly isLocked: Readonly<Ref<boolean>>;

  /** The end padding the page column gives up while locked; the page's scroll region pads its end by it. */
  readonly endClass: Readonly<Ref<string | undefined>>;

  /** Registers a page that owns its scrolling; returns the call that unregisters it. */
  readonly register: () => () => void;
}

/** Injects an `AppFrame`'s page context; absent outside a frame. */
export const appFramePageKey: InjectionKey<AppFramePageContext> = Symbol('AppFramePage');

/**
 * @internal Lets a page inside the frame own its scrolling, and tells whether one does.
 * @param isPhone - Whether the frame serves the phone layout, where main always scrolls the page.
 * @param endClass - The end padding the page column gives up, read reactively.
 */
export function provideAppFramePage(
  isPhone: Readonly<Ref<boolean>>,
  endClass: () => string | undefined,
): Readonly<Ref<boolean>> {
  /* Counted, not flagged: a page that enters before the last one leaves keeps the lock. */
  const pages = shallowRef(0);
  const isLocked = computed(() => pages.value > 0 && !isPhone.value);

  function register(): () => void {
    pages.value += 1;
    let isRegistered = true;
    return () => {
      if (!isRegistered) return;
      isRegistered = false;
      pages.value -= 1;
    };
  }

  provide(appFramePageKey, { isLocked, endClass: computed(endClass), register });
  return isLocked;
}
