import { Temporal } from 'temporal-polyfill';
import { formatZonedTime } from '../../../foundation/datetime/TemporalExtensions';
import { formatDaySpan, type LocaleContextValue } from '../../../foundation/i18n';
import { writeNumber } from '../../../foundation/i18n/IntlFormatters';
import { translateCount } from '../../../foundation/i18n/TranslateCount';
import { calendarEventDays } from './EventCalendarViewerLayout';
import type { EventCalendarViewerEvent } from './EventCalendarViewerTypes';

/** Extends `EventCalendarViewerEvent` with the words the calendar views write for it. */
export const EventCalendarEventExtensions = {
  /** Returns the label, else the locale's words for an untitled event. */
  label(event: EventCalendarViewerEvent, locale: LocaleContextValue): string | number {
    return event.label ?? locale.t('EventCalendarViewer.untitled', undefined, '(no title)');
  },

  /** Names the event for assistive technology by its label and when it starts. */
  name(event: EventCalendarViewerEvent, timeZone: string, locale: LocaleContextValue): string {
    const label = String(EventCalendarEventExtensions.label(event, locale));
    if (event.isAllDay) return `${label}, ${locale.t('EventCalendarViewer.allDay', undefined, 'All day')}`;
    const time = formatZonedTime(event.start.withTimeZone(timeZone), locale.locale.value);
    return locale.t('EventCalendarViewer.eventAt', { title: label, time }, '{title} at {time}');
  },

  /** Returns the color of the event's dot, the theme's primary for an event without one. */
  dotColor(event: EventCalendarViewerEvent): string {
    return event.color || 'var(--color-primary)';
  },

  /** Writes when the event runs: its days when it spans several, else "All day", its start, or start and end. */
  timeLabel(event: EventCalendarViewerEvent, timeZone: string, locale: LocaleContextValue): string {
    const span = calendarEventDays(event, timeZone);
    if (span && !span.first.equals(span.last)) return formatDaySpan(span.first, span.last, locale.locale.value);
    if (event.isAllDay) return locale.t('EventCalendarViewer.allDay', undefined, 'All day');

    const start = formatZonedTime(event.start.withTimeZone(timeZone), locale.locale.value);
    if (Temporal.ZonedDateTime.compare(event.end, event.start) === 0) return start;
    return `${start} – ${formatZonedTime(event.end.withTimeZone(timeZone), locale.locale.value)}`;
  },

  /** Writes a count of events in the locale's plural. */
  countLabel(count: number, locale: LocaleContextValue): string {
    return translateCount(
      locale,
      count,
      { count: writeNumber(count, locale.locale.value) },
      { one: ['MonthView.eventsOne', '{count} event'], many: ['MonthView.events', '{count} events'] },
    );
  },
} as const;
