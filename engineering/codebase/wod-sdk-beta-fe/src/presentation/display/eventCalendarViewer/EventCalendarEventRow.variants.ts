import { Density } from '../../../foundation/styles';

/** Defines the classes of one row's parts. */
export interface EventCalendarEventRowClasses {
  readonly root: string;
  readonly dot: string;
  readonly title: string;
  readonly time: string;
}

/** Maps each density to its row: compact in the phone day list, comfortable in the agenda, spacious in the sheet. */
export const EventCalendarEventRowClass: Readonly<Record<Density, EventCalendarEventRowClasses>> = {
  [Density.Compact]: {
    root: 'flex w-full items-start gap-2 rounded-md p-2 text-start transition-colors hover:bg-muted active:bg-muted',
    dot: 'mt-1 h-2 w-2 shrink-0 rounded-full',
    title: 'block truncate font-medium',
    time: 'block text-muted-foreground tabular-nums',
  },
  [Density.Comfortable]: {
    root: 'flex w-full items-start gap-3 rounded-md p-2 text-start transition-colors hover:bg-muted active:bg-muted',
    dot: 'mt-1 h-2 w-2 shrink-0 rounded-full',
    title: 'block truncate text-sm font-medium',
    time: 'block text-xs text-muted-foreground tabular-nums',
  },
  [Density.Spacious]: {
    root:
      'flex min-h-11 w-full items-start gap-2.5 rounded-md px-2 py-3 text-start transition-colors hover:bg-muted ' +
      'active:bg-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
    dot: 'mt-1.5 h-2 w-2 shrink-0 rounded-full',
    title: 'block font-medium',
    time: 'block text-xs tabular-nums text-muted-foreground',
  },
};

/** Contains the classes of the mark on an event that already runs when the list opens. */
export const EventCalendarOngoingClass =
  'me-1 rounded-sm bg-primary-soft px-1 py-0.5 text-[10px] font-semibold uppercase text-primary-soft-foreground';
