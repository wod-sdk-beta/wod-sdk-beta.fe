import { Severity } from '../../../foundation/styles';
import type { HeatmapCalendarGridCell } from './HeatmapCalendarGridTypes';

/** @internal The tones a day can take. */
type CellTone = NonNullable<HeatmapCalendarGridCell['tone']>;

/** Maps each tone to its fill class per level, level 0 first; a caller's key reads them so it never drifts. */
export const HeatmapCalendarGridFills: Readonly<Record<CellTone, ReadonlyArray<string>>> = {
  [Severity.Success]: ['bg-muted', 'bg-success/30', 'bg-success/55', 'bg-success/80', 'bg-success'],
  [Severity.Warning]: ['bg-muted', 'bg-warning/35', 'bg-warning/60', 'bg-warning/85', 'bg-warning'],
  [Severity.Danger]: ['bg-muted', 'bg-destructive/30', 'bg-destructive/55', 'bg-destructive/80', 'bg-destructive'],
};

/** Contains the fill of a day with no tone or no level. */
export const HeatmapCalendarGridEmptyFill = 'bg-muted';

/** Contains the mark colour on a faint fill, in either theme. */
export const HeatmapCalendarGridFaintMark = 'text-foreground/65';

/** Maps each tone to its mark colour on a strong fill (levels 3-4) and on the middle fill (level 2). */
export const HeatmapCalendarGridMarkColours: Readonly<Record<CellTone, readonly [string, string]>> = {
  [Severity.Success]: ['text-success-foreground/90', 'text-foreground/65 dark:text-success-foreground/90'],
  [Severity.Warning]: ['text-warning-foreground/90', 'text-foreground/65 dark:text-warning-foreground/90'],
  [Severity.Danger]: ['text-destructive-foreground/90', 'text-foreground/65 dark:text-destructive-foreground/90'],
};

/** Contains the classes of the grid's parts; the cells are 22px with 3px gaps below `md`, 20px with 4px from it. */
export const HeatmapCalendarGridClass = {
  /** Refers to the root. */
  Root: 'relative w-max max-w-full min-w-0',
  /** Refers to the day group, whose coarse-pointer hit areas grow by half a gap. */
  Grid:
    'grid w-max gap-[3px] p-1.5 [--coarse-hit-gap:3px] [--heatmap-cell:1.375rem] md:gap-1 ' +
    'md:[--coarse-hit-gap:4px] md:[--heatmap-cell:1.25rem]',
  /** Refers to a month's name above its first column. */
  Month: 'row-start-1 overflow-visible text-[0.6875rem] whitespace-nowrap text-muted-foreground',
  /** Refers to the sticky weekday column. */
  Weekday: 'sticky start-0 z-[1] col-start-1 flex items-center bg-card pe-1 text-[0.6875rem] text-muted-foreground',
  /** Refers to one day's button. */
  Day:
    'relative flex size-(--heatmap-cell) items-center justify-center rounded-[3px] transition-[outline-color] ' +
    'forced-colors:forced-color-adjust-none focus-visible:outline-2 focus-visible:outline-offset-1 ' +
    'focus-visible:outline-primary',
  /** Refers to the ring of the chosen day. */
  Chosen: 'ring-2 ring-primary ring-offset-1 ring-offset-card',
  /** Refers to the lower-right half of a day split between two tones. */
  Split: 'pointer-events-none absolute inset-0 rounded-[3px] [clip-path:polygon(100%_0,100%_100%,0_100%)]',
  /** Refers to today's dot, drawn when today is the chosen day. */
  TodayDot:
    'pointer-events-none absolute -end-1 -top-1 size-[7px] rounded-full bg-foreground ' +
    'shadow-[0_0_0_1.5px_var(--color-card)]',
  /** Refers to today's dashed ring. */
  TodayRing:
    'pointer-events-none absolute inset-0 rounded-[3px] outline-[1.5px] outline-offset-[1.5px] outline-dashed ' +
    'outline-muted-foreground',
  /** Refers to the live pulse of today's mark, still under reduced motion. */
  Live: 'motion-safe:animate-pulse',
  /** Refers to the body of the shared tooltip. */
  Tooltip:
    'max-w-[calc(100vw-1rem)] rounded-md bg-foreground px-2 py-1 text-xs whitespace-nowrap text-background shadow-md',
} as const;
