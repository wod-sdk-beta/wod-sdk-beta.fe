<script lang="ts">
import { Temporal } from 'temporal-polyfill';
import { DaysPerWeek } from '../../../foundation/datetime/TimeUnits';
import type { Weekday } from '../../../foundation/datetime/Weekday';
import type { EventCalendarViewerEvent } from './EventCalendarViewerTypes';

/** Defines props for the month grid. */
export interface MonthViewProps {
  /** A day of the month to draw. */
  readonly focusDay: Temporal.PlainDate;

  /** Today in `timeZone`. */
  readonly today: Temporal.PlainDate;

  /** The zone events project into. */
  readonly timeZone: string;

  /** The events to draw, start ascending. */
  readonly events: ReadonlyArray<EventCalendarViewerEvent>;

  /** The first weekday of a row. */
  readonly weekStartsOn: Weekday;
}

/** @internal One day cell. */
interface MonthCell {
  readonly day: Temporal.PlainDate;
  readonly outOfMonth: boolean;
}

/** @internal One multi-day event's slice of one week row. */
interface BarSegment {
  readonly event: EventCalendarViewerEvent;
  readonly key: string;
  /** Zero-based column of the segment's first day. */
  readonly column: number;
  /** The days the segment covers in this row. */
  readonly span: number;
  /** Zero-based lane, stacked from the top of the row. */
  readonly lane: number;
  /** The event's own first day sits in this row, so the bar starts rounded. */
  readonly isStart: boolean;
  /** The event's own last day sits in this row, so the bar ends rounded. */
  readonly isEnd: boolean;
  readonly label: string;
}

/** @internal What one day of a week row holds under the bars. */
interface DayColumn {
  readonly day: Temporal.PlainDate;
  /** The single-day events that fit under the bars. */
  readonly events: ReadonlyArray<EventCalendarViewerEvent>;
  /** The hidden bars and single-day events of the day together. */
  readonly moreCount: number;
  /** Every single-day event of the day, which the phone dots count. */
  readonly allEvents: ReadonlyArray<EventCalendarViewerEvent>;
  /** All events touching the day, multi-day bars included. */
  readonly eventCount: number;
}

/** @internal One week of the grid. */
interface WeekRow {
  readonly key: string;
  readonly cells: ReadonlyArray<MonthCell>;
  /** The bars that fit; each sits in its own lane of the row. */
  readonly bars: ReadonlyArray<BarSegment>;
  /** The lane rows drawn above the single-day events. */
  readonly laneCount: number;
  readonly columns: ReadonlyArray<DayColumn>;
}

/** The most dots a phone day cell draws before folding the rest into "+N". */
const MaxPhoneDots = 3;

/** The most items a day cell draws, bar lanes and single-day events together; the rest is "+N more". */
const MaxSlots = 4;

/** The week rows of a month grid. */
const WeekCount = 6;

/** The date format of a day in an accessible name. */
const DayNameFormat: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric' };
</script>

<script setup lang="ts">
import { computed, ref, watch, type StyleValue } from 'vue';
import { daysBetween } from '../../../foundation/datetime/TemporalExtensions';
import { dataAttr } from '../../../foundation/dom';
import { DateNameStyle, formatDay, useLocale, weekdayName } from '../../../foundation/i18n';
import { colorBlockStyle } from '../TimeBlockStyles';
import MonthDaySheet from './MonthDaySheet.vue';
import { EventCalendarEventExtensions } from './EventCalendarEventExtensions';
import { calendarEventDays } from './EventCalendarViewerLayout';
import { startOfWeek } from './EventCalendarViewerTypes';
import {
  MonthViewClass,
  monthBarClass,
  monthCellClass,
  monthDateClass,
  monthPhoneDateClass,
  monthPillClass,
} from './MonthView.variants';
import { useIsPhone } from './UseIsPhone';

/** Renders the month grid of an `EventCalendarViewer`. Internal — never exported from the folder. */
defineOptions({ name: 'MonthView' });

const props = defineProps<MonthViewProps>();

const emit = defineEmits<{
  /** Fires when an event block is clicked. */
  'event-click': [event: EventCalendarViewerEvent];
  /** Fires when an empty day cell's date button is clicked. */
  'slot-click': [day: Temporal.PlainDate, hour?: number];
}>();

const locale = useLocale();
const isPhone = useIsPhone();

/** The day whose sheet was opened; it stays set while the sheet animates out. */
const selectedDay = ref<Temporal.PlainDate | null>(null);
const daySheetOpen = ref(false);

/** Reorders the weekday names by `weekStartsOn`. */
const weekdayHeaders = computed(() =>
  Array.from({ length: DaysPerWeek }, (_, i) =>
    weekdayName(
      startOfWeek(props.focusDay, props.weekStartsOn).add({ days: i }).dayOfWeek,
      locale.locale.value,
      DateNameStyle.Short,
    ),
  ),
);

/** Six weeks of cells whose first column is `weekStartsOn`, so the dates land under the right names. */
const cells = computed<Array<MonthCell>>(() => {
  const month = props.focusDay.month;
  const gridStart = startOfWeek(props.focusDay.with({ day: 1 }), props.weekStartsOn);
  return Array.from({ length: WeekCount * DaysPerWeek }, (_, i) => {
    const day = gridStart.add({ days: i });
    return { day, outOfMonth: day.month !== month };
  });
});

/* Multi-day events draw as bars in the lowest free lane, longer first; lanes then pills share the `MaxSlots`. */
const weeks = computed<ReadonlyArray<WeekRow>>(() => {
  const compare = Temporal.PlainDate.compare;
  const bars: Array<{ event: EventCalendarViewerEvent; first: Temporal.PlainDate; last: Temporal.PlainDate }> = [];
  const singles = new Map<string, Array<EventCalendarViewerEvent>>();
  for (const event of props.events) {
    const span = calendarEventDays(event, props.timeZone, props.focusDay.calendarId);
    if (!span) continue;
    if (compare(span.first, span.last) < 0) {
      bars.push({ event, ...span });
      continue;
    }
    const key = span.first.toString();
    const list = singles.get(key);
    if (list) list.push(event);
    else singles.set(key, [event]);
  }
  bars.sort((a, b) => compare(a.first, b.first) || compare(b.last, a.last));

  return Array.from({ length: WeekCount }, (_, row): WeekRow => {
    const rowCells = cells.value.slice(row * DaysPerWeek, (row + 1) * DaysPerWeek);
    const rowStart = rowCells[0]!.day;
    const rowEnd = rowCells.at(-1)!.day;
    const laneEnds: Array<number> = [];
    const segments: Array<BarSegment> = [];
    for (const { event, first, last } of bars) {
      if (compare(last, rowStart) < 0 || compare(first, rowEnd) > 0) continue;
      const from = compare(first, rowStart) < 0 ? rowStart : first;
      const to = compare(last, rowEnd) > 0 ? rowEnd : last;
      const column = daysBetween(rowStart, from);
      const end = daysBetween(rowStart, to);
      const free = laneEnds.findIndex((laneEnd) => laneEnd < column);
      const lane = free < 0 ? laneEnds.length : free;
      laneEnds[lane] = end;
      segments.push({
        event,
        key: `${event.id}-${rowStart.toString()}`,
        column,
        span: end - column + 1,
        lane,
        isStart: compare(first, rowStart) >= 0,
        isEnd: compare(last, rowEnd) <= 0,
        label: barLabel(event, first, last),
      });
    }
    const laneCount = Math.min(laneEnds.length, MaxSlots);
    const drawn = segments.filter((segment) => segment.lane < laneCount);
    const columns = rowCells.map((cell, index): DayColumn => {
      const day = singles.get(cell.day.toString()) ?? [];
      const events = day.slice(0, MaxSlots - laneCount);
      const covering = segments.filter((segment) => segment.column <= index && index < segment.column + segment.span);
      const shown = events.length + covering.filter((segment) => segment.lane < laneCount).length;
      const eventCount = day.length + covering.length;
      return { day: cell.day, events, moreCount: eventCount - shown, allEvents: day, eventCount };
    });
    return { key: rowStart.toString(), cells: rowCells, bars: drawn, laneCount, columns };
  });
});

/** Closes the sheet when the grid under it shows another month or layout. */
watch([() => props.focusDay.toPlainYearMonth().toString(), isPhone], () => {
  daySheetOpen.value = false;
});

function isToday(day: Temporal.PlainDate): boolean {
  return day.equals(props.today);
}

function dateLabel(day: Temporal.PlainDate): string {
  return formatDay(day, locale.locale.value, DayNameFormat);
}

/** Writes a day's accessible name with its event count. */
function countedDateLabel(day: Temporal.PlainDate, count: number): string {
  return `${dateLabel(day)}, ${EventCalendarEventExtensions.countLabel(count, locale)}`;
}

function barLabel(event: EventCalendarViewerEvent, first: Temporal.PlainDate, last: Temporal.PlainDate): string {
  const label = String(EventCalendarEventExtensions.label(event, locale));
  return locale.t(
    'MonthView.eventRange',
    { title: label, start: dateLabel(first), end: dateLabel(last) },
    '{title}, {start} – {end}',
  );
}

function barStyle(bar: BarSegment): StyleValue {
  return {
    ...colorBlockStyle(bar.event.color),
    gridColumn: `${bar.column + 1} / span ${bar.span}`,
    gridRow: String(bar.lane + 2),
  };
}

/* One explicit row for the dates, one per lane and a last one for the pills, so bars line up across the week. */
function rowStyle(week: WeekRow): StyleValue {
  // On a phone the button spans every track, so reserve room for its date and dots above the bars.
  const dateTrack = isPhone.value ? '2.5rem' : 'auto';
  return {
    minHeight: isPhone.value ? '3.25rem' : '96px',
    gridTemplateRows: `${dateTrack}${' auto'.repeat(week.laneCount)} 1fr`,
  };
}

function openDay(press: MouseEvent, day: Temporal.PlainDate): void {
  // Safari need not focus a tapped button; this control is the dialog's return target.
  (press.currentTarget as HTMLButtonElement).focus({ preventScroll: true });
  selectedDay.value = day;
  daySheetOpen.value = true;
}

function onDateClick(press: MouseEvent, day: Temporal.PlainDate): void {
  if (isPhone.value) openDay(press, day);
  emit('slot-click', day);
}

function onSheetEvent(event: EventCalendarViewerEvent): void {
  daySheetOpen.value = false;
  emit('event-click', event);
}

function onEvent(press: MouseEvent, event: EventCalendarViewerEvent): void {
  press.stopPropagation();
  onSheetEvent(event);
}
</script>

<template>
  <div class="flex h-full flex-col border-s border-t border-border">
    <div class="grid grid-cols-7">
      <div v-for="wd in weekdayHeaders" :key="wd" :class="MonthViewClass.Weekday">
        {{ wd }}
      </div>
    </div>
    <div v-for="week in weeks" :key="week.key" class="grid flex-1 grid-cols-7 text-xs" :style="rowStyle(week)">
      <!-- Cell backgrounds and borders, behind every row of the week -->
      <div
        v-for="(cell, index) in week.cells"
        :key="`bg-${cell.day.toString()}`"
        aria-hidden="true"
        :class="monthCellClass(cell.outOfMonth, isToday(cell.day))"
        :style="{ gridColumn: String(index + 1), gridRow: '1 / -1' }"
      />
      <!-- Below `sm` this button is the whole cell and carries the dots; from `sm` it is the date alone. -->
      <button
        v-for="(cell, index) in week.cells"
        :key="`d-${cell.day.toString()}`"
        type="button"
        :class="isPhone ? MonthViewClass.PhoneCell : monthDateClass(cell.outOfMonth, isToday(cell.day))"
        :style="{ gridColumn: String(index + 1), gridRow: isPhone ? '1 / -1' : '1' }"
        :aria-label="isPhone ? countedDateLabel(cell.day, week.columns[index]!.eventCount) : dateLabel(cell.day)"
        :aria-current="isToday(cell.day) ? 'date' : undefined"
        :aria-haspopup="isPhone ? 'dialog' : undefined"
        @click="onDateClick($event, cell.day)"
      >
        <template v-if="isPhone">
          <span :class="monthPhoneDateClass(cell.outOfMonth, isToday(cell.day))">{{ cell.day.day }}</span>
          <span class="flex flex-wrap items-center justify-center gap-0.5">
            <span
              v-for="e in week.columns[index]!.allEvents.slice(0, MaxPhoneDots)"
              :key="e.id"
              aria-hidden="true"
              class="h-1.5 w-1.5 shrink-0 rounded-full"
              :style="{ background: EventCalendarEventExtensions.dotColor(e) }"
            />
            <span
              v-if="week.columns[index]!.allEvents.length > MaxPhoneDots"
              aria-hidden="true"
              class="text-[10px] leading-3 text-muted-foreground"
            >
              +{{ week.columns[index]!.allEvents.length - MaxPhoneDots }}
            </span>
          </span>
        </template>
        <template v-else>{{ cell.day.day }}</template>
      </button>
      <!-- Multi-day bars, in lanes under the dates; below `sm` a bar carries no text. -->
      <component
        :is="isPhone ? 'span' : 'button'"
        v-for="bar in week.bars"
        :key="bar.key"
        :type="isPhone ? undefined : 'button'"
        data-event-bar=""
        :data-bar-lane="bar.lane"
        :data-bar-column="bar.column + 1"
        :data-bar-span="bar.span"
        :data-bar-start="dataAttr(bar.isStart)"
        :data-bar-end="dataAttr(bar.isEnd)"
        :style="barStyle(bar)"
        :class="monthBarClass({ isPhone, hasColor: !!bar.event.color, isStart: bar.isStart, isEnd: bar.isEnd })"
        :aria-label="isPhone ? undefined : bar.label"
        :title="isPhone ? undefined : bar.label"
        :aria-hidden="isPhone || undefined"
        @click="!isPhone && onEvent($event, bar.event)"
      >
        <template v-if="!isPhone">{{ EventCalendarEventExtensions.label(bar.event, locale) }}</template>
      </component>
      <!-- Single-day events under the lanes, from `sm`; below it the date button draws them as dots. -->
      <template v-if="!isPhone">
        <div
          v-for="(column, index) in week.columns"
          :key="`e-${column.day.toString()}`"
          :data-day="column.day.toString()"
          class="flex min-w-0 flex-col gap-0.5 px-1 pb-1"
          :style="{ gridColumn: String(index + 1), gridRow: String(week.laneCount + 2) }"
        >
          <button
            v-for="e in column.events"
            :key="e.id"
            type="button"
            :style="colorBlockStyle(e.color)"
            :class="monthPillClass(!!e.color)"
            :aria-label="EventCalendarEventExtensions.name(e, timeZone, locale)"
            :title="EventCalendarEventExtensions.name(e, timeZone, locale)"
            @click="onEvent($event, e)"
          >
            {{ e.isAllDay ? '• ' : '' }}{{ EventCalendarEventExtensions.label(e, locale) }}
          </button>
          <button
            v-if="column.moreCount > 0"
            type="button"
            aria-haspopup="dialog"
            :aria-label="countedDateLabel(column.day, column.eventCount)"
            :class="MonthViewClass.More"
            @click="openDay($event, column.day)"
          >
            {{ locale.t('MonthView.more', { count: column.moreCount }, '+{count} more') }}
          </button>
        </div>
      </template>
    </div>
    <MonthDaySheet
      v-if="selectedDay"
      v-model:open="daySheetOpen"
      :day="selectedDay"
      :events="events"
      :time-zone="timeZone"
      @event-click="onSheetEvent"
    />
  </div>
</template>
