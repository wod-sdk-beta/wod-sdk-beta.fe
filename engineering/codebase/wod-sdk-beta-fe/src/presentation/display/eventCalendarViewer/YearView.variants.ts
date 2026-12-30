import { cn, FocusRing } from '../../../foundation/styles';

/** Names the custom property that carries a marked day's color. */
export const YearDayTintProperty = '--year-day-tint';

/** Contains the classes of the year view's fixed parts. */
export const YearViewClass = {
  /** Refers to a month's name, which opens the month. */
  Month: cn(
    'max-sm:flex max-sm:min-h-10 max-sm:w-full max-sm:items-center rounded-sm px-1 text-sm font-semibold',
    'text-foreground transition-colors hover:bg-muted active:bg-muted',
    FocusRing.Ring,
  ),
  /** Refers to the count of events beside a month's name. */
  Count: 'rounded-full bg-muted px-1.5 text-[10px] font-medium tabular-nums text-muted-foreground',
} as const;

/** @internal The translucent wash of a marked day, from its own color or the primary token. */
const TintClass = 'bg-[color-mix(in_srgb,var(--year-day-tint,var(--color-primary))_35%,transparent)]';

/** Returns the classes of a day of a mini month. */
export function yearDayClass(hasEvents: boolean, isToday: boolean): string {
  return cn(
    'flex h-6 w-full items-center justify-center rounded-sm text-xs tabular-nums text-foreground transition-colors',
    FocusRing.Ring,
    hasEvents
      ? `${TintClass} font-semibold hover:brightness-95 active:brightness-95 forced-colors:border forced-colors:border-[Highlight]`
      : 'hover:bg-muted active:bg-muted',
    isToday && 'ring-2 ring-primary',
  );
}
