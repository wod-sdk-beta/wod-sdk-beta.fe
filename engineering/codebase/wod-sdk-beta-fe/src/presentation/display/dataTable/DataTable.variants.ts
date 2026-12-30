/* The class tables and long class strings of `DataTable`. */

import { cn, FocusRing, type Align } from '../../../foundation/styles';

/** A column's text side, logical so it mirrors right to left. */
export const ColumnAlignClass: Record<Align, string> = {
  start: 'text-start',
  center: 'text-center',
  end: 'text-end',
};

/** A row-control cell when stacked: inline at the head of its card, with no label. */
export const RowControlCellClass = 'w-10 table-stacked:inline-flex table-stacked:w-auto';

export const SortButtonClass = cn(
  'inline-flex items-center gap-1 rounded-sm transition-colors hover:text-foreground active:text-foreground',
  FocusRing.Ring,
);

export const ExpandButtonClass = cn(
  'inline-flex size-6 items-center justify-center rounded-sm text-muted-foreground',
  'hover:text-foreground active:text-foreground',
  FocusRing.Ring,
);

/** The expand chevron: it mirrors right to left, and points down once its row is expanded. */
export const ExpandIconClass = 'size-4 transition-transform rtl:-scale-x-100';

export const ExpandedIconClass = 'rotate-90 rtl:scale-x-100';

export const ClickableRowClass = cn('cursor-pointer focus-visible:-outline-offset-2', FocusRing.Flush);

export const SelectedRowClass = 'bg-primary-soft/40 hover:bg-primary-soft/60 active:bg-primary-soft/60';
