<script lang="ts">
import { Temporal } from 'temporal-polyfill';
import type { EventCalendarViewerEvent } from './EventCalendarViewerTypes';

/** Defines props for the agenda list. */
export interface AgendaViewProps {
  /** The first day the list covers. */
  readonly focusDay: Temporal.PlainDate;

  /** Today in `timeZone`. */
  readonly today: Temporal.PlainDate;

  /** The zone events project into. */
  readonly timeZone: string;

  /** The events to list. */
  readonly events: ReadonlyArray<EventCalendarViewerEvent>;
}

/** @internal One row: the event, and whether it started before the focus date and is still running. */
interface AgendaEventEntry {
  readonly event: EventCalendarViewerEvent;
  readonly isOngoing: boolean;
}

/** @internal The rows under one day heading. */
interface AgendaGroup {
  readonly key: string;
  readonly day: Temporal.PlainDate;
  readonly events: ReadonlyArray<AgendaEventEntry>;
}

/** The days the list covers from the focus date. */
const AgendaDays = 31;

/** The date format of a day heading. */
const HeadingFormat: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'short', day: 'numeric' };
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { formatDay, useLocale } from '../../../foundation/i18n';
import { cn, Density } from '../../../foundation/styles';
import { calendarHour } from '../DayAxis';
import EventCalendarEventRow from './EventCalendarEventRow.vue';
import { EventCalendarEventExtensions } from './EventCalendarEventExtensions';
import { calendarDay } from './EventCalendarViewerLayout';

/** Renders the chronological agenda list of an `EventCalendarViewer`. Internal — never exported. */
defineOptions({ name: 'AgendaView' });

const props = defineProps<AgendaViewProps>();

const emit = defineEmits<{
  /** Fires when an agenda row is clicked. */
  'event-click': [event: EventCalendarViewerEvent];
}>();

const locale = useLocale();

/* Events still running or starting from the focus date; a running one sits under the focus date itself. */
const groups = computed<ReadonlyArray<AgendaGroup>>(() => {
  const lower = calendarHour(props.focusDay, 0, props.timeZone);
  const upper = calendarHour(props.focusDay.add({ days: AgendaDays }), 0, props.timeZone);
  const compare = Temporal.ZonedDateTime.compare;
  const entries: Array<AgendaEventEntry> = props.events
    .filter((event) => {
      const duration = compare(event.end, event.start);
      return (
        duration >= 0 &&
        compare(event.start, upper) < 0 &&
        (duration === 0 ? compare(event.start, lower) >= 0 : compare(event.end, lower) > 0)
      );
    })
    .map((event) => ({ event, isOngoing: compare(event.start, lower) < 0 }))
    .sort((left, right) => compare(left.event.start, right.event.start));
  const map = new Map<string, { day: Temporal.PlainDate; events: Array<AgendaEventEntry> }>();
  for (const entry of entries) {
    const day = entry.isOngoing
      ? props.focusDay
      : calendarDay(entry.event.start, props.timeZone, props.focusDay.calendarId);
    const key = day.toString();
    const group = map.get(key);
    if (group) group.events.push(entry);
    else map.set(key, { day, events: [entry] });
  }
  return Array.from(map, ([key, group]) => ({ key, ...group }));
});

function headingClass(day: Temporal.PlainDate): string {
  return cn(
    'mb-2 text-xs font-semibold uppercase text-muted-foreground',
    day.equals(props.today) && 'text-primary-soft-foreground',
  );
}
</script>

<template>
  <div v-if="groups.length === 0" class="p-6 text-center text-sm text-muted-foreground">
    {{ locale.t('AgendaView.noUpcomingEvents', undefined, 'No upcoming events.') }}
  </div>
  <ul v-else class="divide-y divide-border">
    <li v-for="group in groups" :key="group.key" class="px-4 py-3">
      <div :class="headingClass(group.day)" :aria-current="group.day.equals(today) ? 'date' : undefined">
        {{ formatDay(group.day, locale.locale.value, HeadingFormat) }}
      </div>
      <ul class="space-y-1">
        <li v-for="entry in group.events" :key="entry.event.id">
          <EventCalendarEventRow
            :event="entry.event"
            :time-zone="timeZone"
            :is-ongoing="entry.isOngoing"
            :density="Density.Comfortable"
            :title="String(EventCalendarEventExtensions.label(entry.event, locale))"
            @select="emit('event-click', entry.event)"
          />
        </li>
      </ul>
    </li>
  </ul>
</template>
