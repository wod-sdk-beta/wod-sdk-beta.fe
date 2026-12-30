// The vocabulary the EventCalendarViewer root and its views share.

import type { Temporal } from 'temporal-polyfill';
import type { Weekday } from '../../../foundation/datetime/Weekday';
import { weekColumnOf } from '../../../foundation/datetime/WeekStart';

/** Defines the EventCalendarViewer visible range mode. */
export const EventCalendarViewerView = {
  /** Refers to the month grid. */
  Month: 'month',
  /** Refers to the week columns. */
  Week: 'week',
  /** Refers to the single-day view. */
  Day: 'day',
  /** Refers to the year of twelve mini months. */
  Year: 'year',
  /** Refers to the chronological agenda list. */
  Agenda: 'agenda',
} as const;

export type EventCalendarViewerView = (typeof EventCalendarViewerView)[keyof typeof EventCalendarViewerView];

/** Defines one event of the calendar. */
export interface EventCalendarViewerEvent {
  /** The event's identity. */
  readonly id: string;

  /** The words the event is drawn and named by. */
  readonly label?: string | number;

  /** The instant the event starts. */
  readonly start: Temporal.ZonedDateTime;

  /** The instant the event ends, exclusive; `start` again for an event that takes no time. */
  readonly end: Temporal.ZonedDateTime;

  /** The CSS color of its block or dot; the theme's primary when omitted. */
  readonly color?: string;

  /** Whether the event takes whole days. */
  readonly isAllDay?: boolean;
}

/** Returns the first day of the week that contains `d`. */
export function startOfWeek(d: Temporal.PlainDate, weekStartsOn: Weekday): Temporal.PlainDate {
  return d.subtract({ days: weekColumnOf(d.dayOfWeek, weekStartsOn) });
}

/** The canonical order the header's view switcher renders its buttons in. */
export const EventCalendarViewerViews: ReadonlyArray<EventCalendarViewerView> = [
  EventCalendarViewerView.Day,
  EventCalendarViewerView.Week,
  EventCalendarViewerView.Month,
  EventCalendarViewerView.Year,
  EventCalendarViewerView.Agenda,
];

/** Returns the offered views in canonical order; an empty or unknown request offers every view. */
export function offeredViews(
  requested: ReadonlyArray<EventCalendarViewerView>,
): ReadonlyArray<EventCalendarViewerView> {
  const offered = EventCalendarViewerViews.filter((view) => requested.includes(view));
  return offered.length > 0 ? offered : EventCalendarViewerViews;
}
