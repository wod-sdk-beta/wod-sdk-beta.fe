import { cn } from '../../../foundation/styles';

/** Contains the classes of the time grid's fixed parts. */
export const TimeGridViewClass = {
  /** Refers to one label of the hour gutter. */
  Hour: 'shrink-0 border-b border-border bg-muted/10 px-1 text-[10px] tabular-nums text-muted-foreground',
  /** Refers to one day's all-day cell. */
  AllDayCell:
    'min-h-7 max-h-[68px] max-sm:max-h-[92px] overflow-hidden border-b border-e border-border bg-muted/10 p-0.5 text-xs',
  /** Refers to the count of all-day events the strip has no room for. */
  AllDayMore: 'inline-flex h-5 items-center rounded-sm bg-muted px-1 text-[10px] font-medium text-muted-foreground',
  /** Refers to the button of one empty hour. */
  Slot: 'block w-full border-b border-border/60 focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2',
} as const;

/** Returns the classes of a day's heading in the day list. */
export function timeGridListHeadingClass(isToday: boolean): string {
  return cn('mb-1 text-xs font-semibold uppercase text-muted-foreground', isToday && 'text-primary-soft-foreground');
}

/** Returns the classes of a day's column header. */
export function timeGridHeaderClass(isToday: boolean): string {
  return cn(
    'h-6 border-b border-e border-border bg-muted/40 px-2 text-xs font-medium',
    isToday && 'bg-primary-soft/30',
  );
}

/* A fixed pill height per breakpoint gives the measured-row count a sure row boundary. */
/** Returns the classes of an all-day pill; one without a color takes the theme's soft primary. */
export function timeGridAllDayClass(hasColor: boolean): string {
  return cn(
    'flex h-5 max-sm:h-7 items-center truncate rounded-sm px-1',
    !hasColor && 'bg-primary-soft text-primary-soft-foreground',
  );
}

/* `max-sm:min-h-7` gives a phone a 28px tap target and leaves a taller block as its duration drew it. */
/** Returns the classes of a timed event's block; one without a color takes the theme's primary. */
export function timeGridBlockClass(hasColor: boolean): string {
  return cn(
    'absolute max-sm:min-h-7 overflow-hidden rounded-sm border border-border/60 px-1 py-0.5 text-start text-xs',
    'font-medium transition-colors hover:brightness-95 active:brightness-95',
    !hasColor && 'bg-primary text-primary-foreground',
  );
}
