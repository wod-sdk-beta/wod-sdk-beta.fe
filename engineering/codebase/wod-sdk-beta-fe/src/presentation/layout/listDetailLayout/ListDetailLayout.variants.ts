import type { Breakpoint } from '../../../foundation/device';
import { FocusRing } from '../../../foundation/styles';

/** Contains the grid classes that set the panes side by side from a breakpoint up, each written out for Tailwind. */
export const SideBySideClass: Record<Breakpoint, string> = {
  sm: 'sm:grid-cols-[var(--ui-list-detail-list-width)_minmax(0,1fr)]',
  md: 'md:grid-cols-[var(--ui-list-detail-list-width)_minmax(0,1fr)]',
  lg: 'lg:grid-cols-[var(--ui-list-detail-list-width)_minmax(0,1fr)]',
  xl: 'xl:grid-cols-[var(--ui-list-detail-list-width)_minmax(0,1fr)]',
  '2xl': '2xl:grid-cols-[var(--ui-list-detail-list-width)_minmax(0,1fr)]',
};

/** The classes of the default back control. */
export const BackButtonClass = [
  '-ms-2 inline-flex min-h-11 items-center gap-1 rounded-md px-2 text-sm font-medium text-muted-foreground',
  'transition-colors hover:bg-muted active:bg-muted hover:text-foreground active:text-foreground',
  FocusRing.Flush,
];
