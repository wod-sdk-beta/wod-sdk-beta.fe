import { Temporal } from 'temporal-polyfill';
import { calendarHourRange, intersectsCalendarDay, placeOnDay, type DayPlacement } from '../DayAxis';
import type { EventCalendarViewerEvent } from './EventCalendarViewerTypes';

/** The shortest block a timed event draws, in minutes, so a zero-length event still reads. */
const MinimumBlockMinutes = 30;

/** Returns an instant's date in the display zone and calendar. */
export function calendarDay(instant: Temporal.ZonedDateTime, zone: string, calendar: string): Temporal.PlainDate {
  return instant.withTimeZone(zone).toPlainDate().withCalendar(calendar);
}

/** Returns the first and last dates an event touches in the display zone; `null` when it ends before it starts. */
export function calendarEventDays(
  event: EventCalendarViewerEvent,
  zone: string,
  calendar: string = event.start.calendarId,
): { first: Temporal.PlainDate; last: Temporal.PlainDate } | null {
  if (Temporal.ZonedDateTime.compare(event.end, event.start) < 0) return null;
  const first = calendarDay(event.start, zone, calendar);
  const endDay = calendarDay(event.end, zone, calendar);
  const last = intersectsCalendarDay(event, endDay, zone) ? endDay : endDay.subtract({ days: 1 });
  return { first, last: Temporal.PlainDate.compare(last, first) < 0 ? first : last };
}

/** Defines where a timed event's block sits in a day column. */
export interface CalendarEventLayout extends DayPlacement {
  readonly event: EventCalendarViewerEvent;
  column: number;
  columns: number;
}

/** Packs intersecting events into separate columns on the calendar's wall-clock axis. */
export function layoutCalendarEvents(
  events: ReadonlyArray<EventCalendarViewerEvent>,
  day: Temporal.PlainDate,
  zone: string,
  range: readonly [number, number],
): ReadonlyArray<CalendarEventLayout> {
  const hours = calendarHourRange(range);
  const items = events
    .flatMap((event): Array<CalendarEventLayout> => {
      const placement = event.isAllDay ? null : placeOnDay(event, day, zone, hours, MinimumBlockMinutes);
      return placement ? [{ event, ...placement, column: 0, columns: 1 }] : [];
    })
    .sort((a, b) => a.start - b.start || b.end - a.end);
  let group: Array<CalendarEventLayout> = [];
  let ends: Array<number> = [];
  let groupEnd = -Infinity;
  const finish = (): void => {
    for (const item of group) item.columns = ends.length;
  };
  for (const item of items) {
    if (item.start >= groupEnd) {
      finish();
      group = [];
      ends = [];
      groupEnd = -Infinity;
    }
    const available = ends.findIndex((end) => end <= item.start);
    item.column = available < 0 ? ends.length : available;
    ends[item.column] = item.end;
    group.push(item);
    groupEnd = Math.max(groupEnd, item.end);
  }
  finish();
  return items;
}
