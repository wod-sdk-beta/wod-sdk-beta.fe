import { cn, FocusRing } from '../../../foundation/styles';

/** Contains the classes of the schedule's frame. */
export const ScheduleViewRootClass = 'overflow-auto rounded-md border border-border bg-card text-sm shadow-sm';

/** Returns the classes of a booking; one without a color takes the theme's soft primary. */
export function scheduleBookingClass(hasColor: boolean): string {
  return cn(
    'absolute inset-y-1 overflow-hidden rounded-md border border-border/60 px-2 py-1 text-start text-xs font-medium',
    'transition-colors hover:brightness-95 active:brightness-95',
    FocusRing.Ring,
    !hasColor && 'bg-primary-soft text-primary-soft-foreground',
  );
}
