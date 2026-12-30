<script lang="ts">
import { Temporal } from 'temporal-polyfill';
import { DaysPerWeek, MonthsPerYear } from '../../../foundation/datetime/TimeUnits';
import type { Weekday } from '../../../foundation/datetime/Weekday';
import type { EventCalendarViewerEvent } from './EventCalendarViewerTypes';

/** Defines props for the year of mini months. */
export interface YearViewProps {
  /** A day of the year to draw. */
  readonly focusDay: Temporal.PlainDate;

  /** Today in `timeZone`. */
  readonly today: Temporal.PlainDate;

  /** The zone events project into. */
  readonly timeZone: string;

  /** The events to mark; their order decides which color tints a day. */
  readonly events: ReadonlyArray<EventCalendarViewerEvent>;

  /** The first weekday of a mini month's rows. */
  readonly weekStartsOn: Weekday;
}

/** @internal One day of a mini month. */
interface YearDay {
  readonly day: Temporal.PlainDate;
  readonly key: string;
  readonly events: ReadonlyArray<EventCalendarViewerEvent>;
  readonly isToday: boolean;
  readonly label: string;
  readonly title: string | undefined;
}

/** @internal One mini month. */
interface YearMonth {
  readonly first: Temporal.PlainDate;
  readonly key: string;
  readonly name: string;
  readonly groupLabel: string;
  readonly eventCount: number;
  readonly countText: string;
  readonly countLabel: string;
  /** Always 42 entries, so every mini month is six rows tall; `null` pads days outside the month. */
  readonly cells: ReadonlyArray<YearDay | null>;
}

/** The cells of a mini month, six week rows, so the months line up in the grid. */
const CellCount = 6 * DaysPerWeek;

/** The date format of a day's accessible name. */
const DayNameFormat: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' };
</script>

<script setup lang="ts">
import { computed, type StyleValue } from 'vue';
import { dataAttr } from '../../../foundation/dom';
import { DateNameStyle, formatDay, formatMonthYear, monthName, useLocale, weekdayName } from '../../../foundation/i18n';
import { writeNumber } from '../../../foundation/i18n/IntlFormatters';
import { translateCount } from '../../../foundation/i18n/TranslateCount';
import { calendarEventDays } from './EventCalendarViewerLayout';
import { startOfWeek } from './EventCalendarViewerTypes';
import { useIsPhone } from './UseIsPhone';
import { YearDayTintProperty, YearViewClass, yearDayClass } from './YearView.variants';

/** Renders the year of twelve mini months of an `EventCalendarViewer`. Internal — never exported from the folder. */
defineOptions({ name: 'YearView' });

const props = defineProps<YearViewProps>();

const emit = defineEmits<{
  /** Fires when a month name is clicked, with the first day of that month. */
  'month-click': [month: Temporal.PlainDate];
  /** Fires when a day button is clicked, with that day. */
  'day-click': [day: Temporal.PlainDate];
}>();

const locale = useLocale();
const isPhone = useIsPhone();

const weekdayInitials = computed(() =>
  Array.from({ length: DaysPerWeek }, (_, i) =>
    weekdayName(
      startOfWeek(props.focusDay, props.weekStartsOn).add({ days: i }).dayOfWeek,
      locale.locale.value,
      DateNameStyle.Narrow,
    ),
  ),
);

/* The year's events indexed by day, each walking only its own days inside the year. */
const eventIndex = computed(() => {
  const compare = Temporal.PlainDate.compare;
  const yearStart = props.focusDay.with({ month: 1, day: 1 });
  const yearEnd = props.focusDay.with({ month: 12, day: 31 });
  const byDay = new Map<string, Array<EventCalendarViewerEvent>>();
  const byMonth = Array.from({ length: MonthsPerYear }, () => new Set<EventCalendarViewerEvent>());
  for (const event of props.events) {
    const span = calendarEventDays(event, props.timeZone, props.focusDay.calendarId);
    if (!span) continue;
    const stop = compare(span.last, yearEnd) > 0 ? yearEnd : span.last;
    let day = compare(span.first, yearStart) < 0 ? yearStart : span.first;
    while (compare(day, stop) <= 0) {
      const key = day.toString();
      const list = byDay.get(key);
      if (list) list.push(event);
      else byDay.set(key, [event]);
      byMonth[day.month - 1]!.add(event);
      day = day.add({ days: 1 });
    }
  }
  return { byDay, byMonth };
});

const months = computed<ReadonlyArray<YearMonth>>(() => {
  const { byDay, byMonth } = eventIndex.value;
  return Array.from({ length: MonthsPerYear }, (_, i): YearMonth => {
    const first = props.focusDay.with({ month: i + 1, day: 1 });
    const gridStart = startOfWeek(first, props.weekStartsOn);
    const eventCount = byMonth[i]!.size;
    const countLabel = eventCount > 0 ? eventsLabel(eventCount) : '';
    const cells = Array.from({ length: CellCount }, (_, cellIndex): YearDay | null => {
      const day = gridStart.add({ days: cellIndex });
      if (day.month !== first.month) return null;
      const key = day.toString();
      const events = byDay.get(key) ?? [];
      const date = formatDay(day, locale.locale.value, DayNameFormat);
      const count = events.length > 0 ? eventsLabel(events.length) : undefined;
      return {
        day,
        key,
        events,
        isToday: day.equals(props.today),
        label: count === undefined ? date : locale.t('YearView.dayLabel', { date, events: count }, '{date}, {events}'),
        title: count,
      };
    });
    return {
      first,
      key: first.toString(),
      name: monthName(first.month, locale.locale.value, DateNameStyle.Long),
      groupLabel: formatMonthYear(first, locale.locale.value),
      eventCount,
      countText: writeNumber(eventCount, locale.locale.value),
      countLabel,
      cells,
    };
  });
});

function eventsLabel(count: number): string {
  return translateCount(
    locale,
    count,
    { count },
    { one: ['YearView.eventsOne', '{count} event'], many: ['YearView.events', '{count} events'] },
  );
}

/* The first event's color rides in a custom property; without one the wash falls back to the primary token. */
function dayStyle(cell: YearDay): StyleValue | undefined {
  const color = cell.events[0]?.color;
  return color ? { [YearDayTintProperty]: color } : undefined;
}
</script>

<template>
  <div class="grid grid-cols-2 gap-4 p-4 md:grid-cols-3 lg:grid-cols-4">
    <section
      v-for="month in months"
      :key="month.key"
      role="group"
      :aria-label="month.groupLabel"
      class="rounded-md border border-border bg-card p-2"
    >
      <div class="mb-1 flex items-center justify-between gap-2">
        <button type="button" :class="YearViewClass.Month" @click="emit('month-click', month.first)">
          {{ month.name }}
        </button>
        <span
          v-if="month.eventCount > 0"
          role="img"
          :aria-label="month.countLabel"
          :title="month.countLabel"
          :class="YearViewClass.Count"
          >{{ month.countText }}</span
        >
      </div>
      <div class="grid grid-cols-7 gap-0.5 text-center">
        <span
          v-for="(initial, index) in weekdayInitials"
          :key="index"
          aria-hidden="true"
          class="text-[10px] font-medium uppercase text-muted-foreground"
          >{{ initial }}</span
        >
        <template v-for="(cell, index) in month.cells" :key="cell ? cell.key : `blank-${index}`">
          <span v-if="!cell" aria-hidden="true" />
          <!-- Below `sm` a day only reads: a mini month is too cramped to tap. -->
          <component
            :is="isPhone ? 'span' : 'button'"
            v-else
            :type="isPhone ? undefined : 'button'"
            :role="isPhone ? 'img' : undefined"
            :class="yearDayClass(cell.events.length > 0, cell.isToday)"
            :style="dayStyle(cell)"
            :aria-label="cell.label"
            :aria-current="cell.isToday ? 'date' : undefined"
            :title="cell.title"
            :data-today="dataAttr(cell.isToday)"
            :data-event-count="cell.events.length > 0 ? cell.events.length : undefined"
            @click="!isPhone && emit('day-click', cell.day)"
          >
            {{ cell.day.day }}
          </component>
        </template>
      </div>
    </section>
  </div>
</template>
