import { cn, FocusRing } from '../../../foundation/styles';

/** Contains the classes of the chart's frame. */
export const GanttTimelineRootClass = 'overflow-auto rounded-md border border-border bg-card text-sm shadow-sm';

/** Returns the classes of a day's header cell; a weekend is shaded and the first of a month takes a stronger edge. */
export function ganttHeaderCellClass(isShaded: boolean, isMonthStart: boolean): string {
  return cn(
    'border-e border-border text-[10px] tabular-nums',
    isShaded && 'bg-muted/40',
    isMonthStart && 'border-s-2 border-s-border-strong',
  );
}

/** Returns the classes of one day of the gridline layer. */
export function ganttGridlineClass(isShaded: boolean): string {
  return cn('border-e border-border/60', isShaded && 'bg-muted/30');
}

/** Returns the classes of a task bar; one without a color takes the theme's primary. */
export function ganttBarClass(hasColor: boolean): string {
  return cn(
    'absolute inset-y-1.5 overflow-hidden rounded-md border border-border/60 px-2 text-start text-xs font-medium',
    'transition-colors hover:brightness-95 active:brightness-95',
    FocusRing.Ring,
    !hasColor && 'bg-primary text-primary-foreground',
  );
}
