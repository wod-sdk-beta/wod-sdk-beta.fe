// Contains the looks the month grid, the period grid and the calendars share.

import { cn, FocusRing } from '../../foundation/styles';

/** Contains the classes of the framed panel a month or period grid sits in. */
export const GridFrameClass =
  'inline-flex flex-col gap-2 rounded-md border border-border bg-popover p-3 text-popover-foreground';

/** Contains the classes of the buttons that page a grid back and forth. */
export const GridNavButtonClass = cn(
  'grid h-7 w-7 place-items-center rounded-sm text-muted-foreground transition-colors',
  'hover:bg-muted active:bg-muted hover:text-foreground active:text-foreground',
  FocusRing.Ring,
);

/** Contains the hover of a grid cell, tinted: `popover` and `muted` are too close for a muted one to show. */
export const GridCellHoverClass =
  'hover:bg-primary/10 active:bg-primary/10 hover:text-foreground active:text-foreground';

/* A selected cell restates each hover, or the grid's `hover:text-foreground` turns its number dark. */
/** Contains the classes of a selected day: the accent fill, which a hover only deepens. */
export const SelectedDayClass =
  'bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/90 ' +
  'hover:text-primary-foreground active:text-primary-foreground';
