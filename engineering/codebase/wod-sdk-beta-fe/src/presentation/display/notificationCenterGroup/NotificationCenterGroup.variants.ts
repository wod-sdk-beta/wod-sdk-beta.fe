import { CoarseHitArea, FocusRing } from '../../../foundation/styles';

/** Contains the classes of the header's icon buttons: 28px, with a 44px hit area under a coarse pointer. */
export const CenterHeaderActionClasses = [
  'relative inline-flex size-7 items-center justify-center rounded-md text-muted-foreground',
  'hover:bg-muted active:bg-muted hover:text-foreground active:text-foreground',
  FocusRing.Ring,
  CoarseHitArea.After,
];

/** Contains the classes of the count beside the title, over the badge's own. */
export const CenterTitleCountClass = 'bg-primary text-[10px] leading-5 text-primary-foreground';

/** Contains the classes of the pop-up pause select. */
export const CenterPauseSelectClasses = [
  'min-w-0 max-w-full rounded-md border border-border bg-background px-2 py-1',
  FocusRing.Flush,
  'pointer-coarse:min-h-11 pointer-coarse:text-base',
];

/** Contains the classes of the bell's pause cue, which pulses when a notice is suppressed. */
export const CenterCueClasses = [
  'pointer-events-none absolute inset-0 rounded-full border border-primary/60 bg-primary/20 opacity-0',
  'forced-colors:border-[Highlight]',
];

/** Contains the classes that place the unread count on the bell, over the badge's own. */
export const CenterUnreadBadgeClasses = [
  'pointer-events-none absolute -end-0.5 -top-0.5 h-4 min-w-4 bg-primary px-1 text-[10px] leading-4',
  'text-primary-foreground tabular-nums ring-2 ring-background',
];

/** Contains the classes of an interactive row; it isolates its layers, so the select button stays above its fill. */
export const CenterRowInteractiveClasses = 'isolate cursor-pointer hover:bg-muted active:bg-muted';

/** Contains the classes of the select button: the size of the row, behind its content. */
export const CenterRowSelectClasses = ['absolute inset-0 -z-10 cursor-pointer rounded-md', FocusRing.Ring];

/** Contains the classes of a row's close button, shown on hover, on focus and where nothing hovers. */
export const CenterRowCloseClasses = [
  'absolute end-2 top-2 inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground opacity-0',
  'group-hover/notif:opacity-100 group-focus-within/notif:opacity-100 [@media(hover:none)]:opacity-100',
  'hover:bg-background active:bg-background hover:text-foreground active:text-foreground focus-visible:opacity-100',
  FocusRing.Ring,
];

/** Contains the classes of a row's delete button. */
export const CenterRowDeleteClasses = [
  'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground',
  'hover:bg-muted active:bg-muted hover:text-foreground active:text-foreground',
  FocusRing.Ring,
];
