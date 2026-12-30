import type { Temporal } from 'temporal-polyfill';
import type { Severity } from '../../../foundation/styles';

/** Defines the inner mark of a day, so colour is never the only signal. */
export const HeatmapCalendarGridMark = {
  /** Refers to a half-filled dot. */
  Half: 'half',
  /** Refers to a cross. */
  Cross: 'cross',
} as const;

export type HeatmapCalendarGridMark = (typeof HeatmapCalendarGridMark)[keyof typeof HeatmapCalendarGridMark];

/** Defines the fill steps of a day, from none (0) to full (4). */
export const HeatmapCalendarGridLevels = [0, 1, 2, 3, 4] as const;

export type HeatmapCalendarGridLevel = (typeof HeatmapCalendarGridLevels)[number];

/** Represents one day of the grid as the caller computed it. */
export interface HeatmapCalendarGridCell {
  /** The calendar day. */
  readonly date: Temporal.PlainDate;
  /** The fill tone; omitted, the day reads empty. */
  readonly tone?: Extract<Severity, typeof Severity.Success | typeof Severity.Warning | typeof Severity.Danger>;
  /** The fill step, 0 to 4. Default 0, the empty fill whatever the tone. */
  readonly level?: HeatmapCalendarGridLevel;
  /** The inner mark drawn over the fill. */
  readonly mark?: HeatmapCalendarGridMark;
  /** The tone of the lower-right half, for a day split between two outcomes; it takes the day's level. */
  readonly split?: HeatmapCalendarGridCell['tone'];
  /** The tooltip text and the day's accessible name. */
  readonly label: string;
}

/** Defines the day the shared tooltip describes, and the cell it points at. */
export interface HeatmapCalendarGridHint {
  readonly key: string;
  readonly label: string;
  readonly anchor: HTMLElement;
}
