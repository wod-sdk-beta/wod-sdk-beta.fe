import { cn, FocusRing } from '../../../foundation/styles';

/** Contains the classes of the month grid's fixed parts. */
export const MonthViewClass = {
  /** Refers to a weekday name above its column. */
  Weekday:
    'border-b border-e border-border bg-muted/40 py-1.5 text-center text-xs font-medium uppercase ' +
    'text-muted-foreground sm:px-2 sm:py-1 sm:text-start',
  /** Refers to the phone's whole-cell button, which opens the day's sheet. */
  PhoneCell: cn(
    'flex min-h-11 w-full flex-col items-center gap-0.5 pt-1 pb-0.5 transition-colors hover:bg-muted active:bg-muted',
    FocusRing.Ring,
    'focus-visible:ring-inset',
  ),
  /** Refers to the "+N more" button under a day's events. */
  More:
    'min-h-6 rounded-sm px-1 text-start text-xs text-muted-foreground hover:bg-muted active:bg-muted ' +
    'hover:text-foreground active:text-foreground focus-visible:ring-2 focus-visible:ring-inset ' +
    'focus-visible:ring-ring sm:max-lg:min-h-10 pointer-coarse:min-h-11',
} as const;

/** Returns the classes of a day cell's background. */
export function monthCellClass(isOutsideMonth: boolean, isToday: boolean): string {
  return cn('border-b border-e border-border', isOutsideMonth && 'bg-muted/20', isToday && 'bg-primary-soft/20');
}

// Under a coarse pointer the date is 44px tall and takes the tap at least 44px wide, its number staying in place.
/** Returns the classes of the wide layout's date button. */
export function monthDateClass(isOutsideMonth: boolean, isToday: boolean): string {
  return cn(
    'mx-1 mb-1 mt-1 self-start justify-self-start rounded-sm px-1 text-xs tabular-nums transition-colors',
    'sm:max-lg:min-h-10 sm:max-lg:min-w-10 pointer-coarse:min-h-11 pointer-coarse:relative',
    'pointer-coarse:after:absolute pointer-coarse:after:inset-y-0 pointer-coarse:after:start-0',
    'pointer-coarse:after:w-full pointer-coarse:after:min-w-11',
    isOutsideMonth ? 'text-muted-foreground' : 'text-foreground',
    isToday && 'bg-primary text-primary-foreground',
    'hover:bg-muted active:bg-muted',
  );
}

/** Returns the classes of the date number inside the phone's cell button. */
export function monthPhoneDateClass(isOutsideMonth: boolean, isToday: boolean): string {
  return cn(
    'flex h-5 w-5 items-center justify-center rounded-sm text-xs tabular-nums',
    isOutsideMonth ? 'text-muted-foreground' : 'text-foreground',
    isToday && 'bg-primary text-primary-foreground',
  );
}

/** Returns the classes of a single-day event's pill; one without a color takes the theme's soft primary. */
export function monthPillClass(hasColor: boolean): string {
  return cn(
    'truncate rounded-sm px-1.5 py-0.5 text-start text-xs font-medium transition-colors hover:brightness-95 ' +
      'active:brightness-95 sm:max-lg:min-h-10 pointer-coarse:min-h-11',
    !hasColor && 'bg-primary-soft text-primary-soft-foreground',
  );
}

/** Defines what a bar segment's classes follow. */
export interface MonthBarLook {
  readonly isPhone: boolean;
  readonly hasColor: boolean;
  /** The event starts in this row. */
  readonly isStart: boolean;
  /** The event ends in this row. */
  readonly isEnd: boolean;
}

/* Logical corners, so a right-to-left grid rounds the real first and last day; a continuing edge stays square. */
/** Returns the classes of a multi-day bar segment: a thin line without text on a phone. */
export function monthBarClass({ isPhone, hasColor, isStart, isEnd }: MonthBarLook): string {
  if (isPhone) {
    return cn(
      'pointer-events-none mb-0.5 h-1 min-w-0 rounded-full',
      !hasColor && 'bg-primary-soft',
      isStart ? 'ms-0.5 rounded-s-full' : 'rounded-s-none',
      isEnd ? 'me-0.5 rounded-e-full' : 'rounded-e-none',
    );
  }
  return cn(
    'mb-0.5 min-w-0 truncate py-0.5 text-start text-xs font-medium transition-colors hover:brightness-95 ' +
      'active:brightness-95 sm:max-lg:min-h-10 pointer-coarse:min-h-11 px-1.5',
    !hasColor && 'bg-primary-soft text-primary-soft-foreground',
    isStart ? 'ms-0.5 rounded-s-sm' : 'rounded-s-none',
    isEnd ? 'me-0.5 rounded-e-sm' : 'rounded-e-none',
  );
}
