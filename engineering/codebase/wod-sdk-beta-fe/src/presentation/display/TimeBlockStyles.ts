import type { CSSProperties } from 'vue';
import { HoursPerDay, TimeFieldWidth } from '../../foundation/datetime/TimeUnits';
import { readableForeground } from '../../foundation/themes';

/* What the calendar views, the schedule and the Gantt chart share of their time blocks. */

/** Returns the paint of a block in a consumer's color, with the text pole that reads on it. */
export function colorBlockStyle(color: string | undefined): CSSProperties {
  return { background: color, color: readableForeground(color) ?? undefined };
}

/** Returns the `HH:00` label of the hour `index` places after `startHour`. */
export function hourLabel(startHour: number, index: number): string {
  return `${String((startHour + index) % HoursPerDay).padStart(TimeFieldWidth, '0')}:00`;
}
