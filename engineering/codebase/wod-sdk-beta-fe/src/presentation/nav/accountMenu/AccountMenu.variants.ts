import { FocusRing, tv } from '../../../foundation/styles';

/** The avatar button that opens the menu. */
export const accountMenuTriggerVariants = tv({
  base: [
    'group/account-menu inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-transparent',
    'py-1 ps-1 pe-2 text-foreground transition-colors motion-reduce:transition-none',
    'hover:border-primary/15 active:border-primary/15 hover:bg-primary-soft active:bg-primary-soft',
    'data-[state=open]:border-primary/15 data-[state=open]:bg-primary-soft',
    'disabled:pointer-events-none disabled:opacity-60',
    FocusRing.Ring,
  ],
});

/** The chevron of the trigger, turned while the menu is open. */
export const accountMenuChevronVariants = tv({
  base: [
    'text-muted-foreground transition-transform duration-200 motion-reduce:transition-none',
    'group-data-[state=open]/account-menu:rotate-180',
  ],
});

/** The menu surface: it fits a phone's width, stays under the top bar and scrolls when its sections outgrow it. */
export const accountMenuPanelVariants = tv({
  base: 'w-[min(18.5rem,calc(100vw-1.5rem))] max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain',
});
