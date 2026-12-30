import { cn, CoarseHitArea } from '../../../foundation/styles';

/** Contains the classes of the header's controls and the viewer's frame. */
export const EventCalendarViewerClass = {
  /** Refers to the viewer's root. */
  Root: 'flex flex-col overflow-hidden rounded-md border border-border bg-card text-sm shadow-sm',
  /** Refers to the Today button. */
  Today: cn(
    'inline-flex h-11 shrink-0 items-center rounded-md border border-border bg-background px-2.5 text-xs font-medium',
    'enabled:hover:bg-muted enabled:active:bg-muted disabled:opacity-50 sm:h-7 pointer-coarse:relative',
    CoarseHitArea.After,
  ),
  /** Refers to the Previous and Next buttons. */
  Step: cn(
    'inline-flex size-11 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted',
    'active:bg-muted sm:size-7 pointer-coarse:relative',
    CoarseHitArea.After,
  ),
  /** Refers to one button of the view switcher. */
  View:
    'h-11 min-w-0 flex-1 px-0.5 text-xs min-[360px]:px-1 sm:h-6 sm:flex-none sm:px-2 ' +
    'data-[pressed=false]:hover:text-foreground data-[pressed=false]:active:text-foreground ' +
    'data-[pressed=false]:focus-visible:text-foreground',
} as const;

// A filled `toolbarExtra` slot needs a row of its own, so the header then wraps up to `lg`, else up to `sm`.
/** Returns the classes of the header. */
export function calendarHeaderClass(hasToolbarExtra: boolean): string {
  return cn(
    'flex flex-wrap items-center gap-1 border-b border-border bg-muted/30 px-2 py-2 min-[360px]:gap-2 min-[360px]:px-3',
    hasToolbarExtra ? 'lg:flex-nowrap' : 'sm:flex-nowrap',
  );
}

/** Returns the classes of the view switcher, which moves to the row's end once the header stops wrapping. */
export function calendarSwitcherClass(hasToolbarExtra: boolean): string {
  return cn(
    'flex w-full flex-nowrap items-center gap-0.5 p-0.5',
    hasToolbarExtra ? 'lg:ms-auto lg:w-auto' : 'sm:ms-auto sm:w-auto',
  );
}
