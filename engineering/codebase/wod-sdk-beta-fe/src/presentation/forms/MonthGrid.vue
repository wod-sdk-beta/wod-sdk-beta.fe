<script lang="ts">
import type { Temporal } from 'temporal-polyfill';
import type { Weekday } from '../../foundation/datetime/Weekday';
import { AriaAttribute } from '../../foundation/dom';

/** @internal An attribute name this component derives or requires. */
type DayAttribute = typeof AriaAttribute.Selected;

/** Defines the extra attributes a calendar puts on a day cell: its selection, `data-*` and hover listeners. */
export interface MonthGridDayProps extends Readonly<Partial<Record<DayAttribute, boolean>>> {
  readonly class?: string;
  readonly onPointerenter?: (event: PointerEvent) => void;
  readonly onPointerleave?: (event: PointerEvent) => void;
  readonly [key: `data-${string}`]: string | boolean | undefined;
}

/** Defines what the grid already knows about a day it asks a calendar about. */
export interface MonthGridDayMeta {
  readonly isOutOfMonth: boolean;
  readonly isToday: boolean;
}

/** Defines props for the month grid the calendars share. */
export interface MonthGridProps {
  /** The grid's accessible name; the framed panel around it has none. */
  readonly label: string;

  /** The first day of the visible month. */
  readonly viewMonth: Temporal.PlainDate;

  /** The focused day, which holds the tab stop while it is on view and enabled. */
  readonly focusedDate: Temporal.PlainDate;

  /** The first weekday of a row. Default the locale's: Sunday for `en`, Monday for `ru` and `uz`. */
  readonly weekStartsOn?: Weekday;

  /** The predicate marking a day as disabled. */
  readonly isDayDisabled?: (date: Temporal.PlainDate) => boolean;

  /** Takes the day activated by click, Enter or Space. */
  readonly onDayActivate?: (date: Temporal.PlainDate) => void;

  /** The extra per-day attributes for selection styling and hover listeners. */
  readonly dayProps?: (date: Temporal.PlainDate, meta: MonthGridDayMeta) => MonthGridDayProps | undefined;
}

/** @internal The farthest a keyboard move scans past disabled days, which covers a year's jump. */
const MaxDisabledSkip = 400;

/** @internal The cells of the grid, six week rows, so every month is as tall. */
const CellCount = 6 * DaysPerWeek;

/** @internal One prepared cell, so a render asks each question of a day once. */
interface MonthGridDay extends MonthGridDayMeta {
  readonly date: Temporal.PlainDate;
  readonly iso: string;
  readonly name: string;
  readonly isDisabled: boolean;
  readonly attrs: Readonly<Record<string, unknown>>;
  readonly class: string;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef, watch } from 'vue';
import { ChevronLeft, ChevronRight } from 'lucide-vue-next';
import { addDays, addMonths, startOfMonth, today } from '../../foundation/datetime/TemporalExtensions';
import { DaysPerWeek, MonthsPerYear } from '../../foundation/datetime/TimeUnits';
import { weekColumnOf, weekStartOf } from '../../foundation/datetime/WeekStart';
import { ButtonType, dataAttr, isRightToLeft, Key, KeyExtensions } from '../../foundation/dom';
import { DateNameStyle, formatCalendarDay, formatMonthYear, useLocale, weekdayName } from '../../foundation/i18n';
import { useRootAttrs } from '../../foundation/styles';
import { GridFrameClass, GridNavButtonClass } from './CalendarStyles';
import { monthGridDayVariants } from './MonthGrid.variants';
import { useGridEntryFocus } from './UseGridEntryFocus';

/** Renders the 42-cell month grid: month nav, weekday row and keyboard-navigable day cells. */
defineOptions({ name: 'MonthGrid', inheritAttrs: false });

const props = defineProps<MonthGridProps>();

const emit = defineEmits<{
  /** Fires with the first day of a month the reader pages, moves or clicks to. */
  'update:viewMonth': [date: Temporal.PlainDate];
  /** Fires when a key or a click moves the focused day. */
  'update:focusedDate': [date: Temporal.PlainDate];
}>();

const { classes } = useRootAttrs(() => GridFrameClass);
const locale = useLocale();

const root = useTemplateRef<HTMLDivElement>('root');
const grid = useTemplateRef<HTMLDivElement>('grid');

/** The weekday of a row's first cell. */
const firstWeekday = computed(() => props.weekStartsOn ?? weekStartOf(locale.locale.value));

/** The dates on view with their names, apart from `days`, which a hover over a range computes again. */
const dates = computed(() => {
  const first = startOfMonth(props.viewMonth);
  const start = addDays(first, -columnOf(first));
  return Array.from({ length: CellCount }, (_, index) => {
    const date = addDays(start, index);
    return { date, isOutOfMonth: date.month !== first.month, name: dayName(date) };
  });
});

const days = computed<ReadonlyArray<MonthGridDay>>(() => {
  const now = today();
  return dates.value.map((cell) => prepareDay(cell.date, cell.name, cell.isOutOfMonth, now));
});

const weeks = computed(() =>
  Array.from({ length: days.value.length / DaysPerWeek }, (_, week) =>
    days.value.slice(week * DaysPerWeek, (week + 1) * DaysPerWeek),
  ),
);

/** The roving tab stop: the focused day, else the month's first enabled one, so the grid stays Tab-reachable. */
const tabStop = computed(() => {
  const focused = days.value.find((day) => day.date.equals(props.focusedDate));
  if (focused && !focused.isDisabled) return focused.iso;
  const inMonth = days.value.filter((day) => !day.isOutOfMonth);
  const enabled = inMonth.find((day) => !day.isDisabled) ?? days.value.find((day) => !day.isDisabled);
  return (enabled ?? focused ?? inMonth[0])?.iso;
});

const monthLabel = computed(() => formatMonthYear(props.viewMonth, locale.locale.value));

const weekdayLabels = computed(() =>
  dates.value
    .slice(0, DaysPerWeek)
    .map(({ date }) => weekdayName(date.dayOfWeek, locale.locale.value, DateNameStyle.Short)),
);

/* Set by a keyboard move or a click, so the focus watcher never takes page focus when a calendar mounts. */
let isInteracted = false;

/* Moves DOM focus to the focused day after a keyboard move. */
watch(
  () => props.focusedDate,
  (next) => {
    if (!isInteracted) return;
    grid.value?.querySelector<HTMLButtonElement>(`[data-date="${next.toString()}"]`)?.focus();
  },
  { flush: 'post' },
);

useGridEntryFocus(root, grid);

/** Returns a day's column in its week row, 0 to 6. */
function columnOf(date: Temporal.PlainDate): number {
  return weekColumnOf(date.dayOfWeek, firstWeekday.value);
}

/** Returns a day's accessible name, its weekday and whole date, since the cell shows the number alone. */
function dayName(date: Temporal.PlainDate): string {
  const language = locale.locale.value;
  const iso = date.toString();
  return `${weekdayName(date.dayOfWeek, language)}, ${formatCalendarDay(iso, language, true) ?? iso}`;
}

/** Returns a day's cell with everything the template binds. */
function prepareDay(
  date: Temporal.PlainDate,
  name: string,
  isOutOfMonth: boolean,
  now: Temporal.PlainDate,
): MonthGridDay {
  const isToday = date.equals(now);
  const isDisabled = props.isDayDisabled?.(date) ?? false;
  const dayProps: MonthGridDayProps = props.dayProps?.(date, { isOutOfMonth, isToday }) ?? {};
  const { class: dayClass, ...rest } = dayProps;
  return {
    date,
    iso: date.toString(),
    name,
    isOutOfMonth,
    isToday,
    isDisabled,
    attrs: rest,
    class: monthGridDayVariants({ isOutOfMonth, isDisabled, class: dayClass }),
  };
}

/** Moves focus toward a day, skipping disabled ones and clamping back at the range edges. */
function moveFocus(next: Temporal.PlainDate, direction: 1 | -1): void {
  const isDisabled = props.isDayDisabled;
  let target = next;
  if (isDisabled) {
    for (let steps = 0; isDisabled(target) && steps < MaxDisabledSkip; steps += 1) target = addDays(target, direction);
    if (isDisabled(target)) {
      target = next;
      for (let steps = 0; isDisabled(target) && steps < MaxDisabledSkip; steps += 1) {
        target = addDays(target, -direction);
      }
    }
    if (isDisabled(target)) return;
  }
  isInteracted = true;
  if (target.month !== props.viewMonth.month || target.year !== props.viewMonth.year) {
    emit('update:viewMonth', startOfMonth(target));
  }
  emit('update:focusedDate', target);
}

function onCellKeydown(event: KeyboardEvent, day: MonthGridDay): void {
  if (KeyExtensions.isActivation(event)) {
    event.preventDefault();
    if (!day.isDisabled) props.onDayActivate?.(day.date);
    return;
  }
  const { date } = day;
  const { next, previous } = KeyExtensions.inlineKeys(isRightToLeft(grid.value));
  const months = event.shiftKey ? MonthsPerYear : 1;
  const column = columnOf(date);
  /* Home and End scan toward the day they left, so a disabled week edge stops at the first enabled day. */
  const moves: Readonly<Record<string, readonly [Temporal.PlainDate, 1 | -1]>> = {
    [next]: [addDays(date, 1), 1],
    [previous]: [addDays(date, -1), -1],
    [Key.ArrowDown]: [addDays(date, DaysPerWeek), 1],
    [Key.ArrowUp]: [addDays(date, -DaysPerWeek), -1],
    [Key.Home]: [addDays(date, -column), 1],
    [Key.End]: [addDays(date, DaysPerWeek - 1 - column), -1],
    [Key.PageDown]: [addMonths(date, months), 1],
    [Key.PageUp]: [addMonths(date, -months), -1],
  };
  const move = moves[event.key];
  if (!move) return;
  event.preventDefault();
  moveFocus(move[0], move[1]);
}

function onCellClick(day: MonthGridDay): void {
  if (day.isDisabled) return;
  isInteracted = true;
  props.onDayActivate?.(day.date);
  emit('update:focusedDate', day.date);
  if (day.isOutOfMonth) emit('update:viewMonth', startOfMonth(day.date));
}

/** The root element. */
defineExpose({ el: root });
</script>

<template>
  <div ref="root" :class="classes">
    <div class="flex items-center justify-between gap-2 px-1">
      <button
        :type="ButtonType.Button"
        :aria-label="locale.t('MonthGrid.previousMonth', undefined, 'Previous month')"
        :class="GridNavButtonClass"
        @click="emit('update:viewMonth', addMonths(props.viewMonth, -1))"
      >
        <ChevronLeft class="h-4 w-4 rtl:-scale-x-100" />
      </button>
      <div class="text-sm font-medium" aria-live="polite">{{ monthLabel }}</div>
      <button
        :type="ButtonType.Button"
        :aria-label="locale.t('MonthGrid.nextMonth', undefined, 'Next month')"
        :class="GridNavButtonClass"
        @click="emit('update:viewMonth', addMonths(props.viewMonth, 1))"
      >
        <ChevronRight class="h-4 w-4 rtl:-scale-x-100" />
      </button>
    </div>

    <div class="grid grid-cols-7 gap-0 px-1">
      <div
        v-for="label in weekdayLabels"
        :key="label"
        class="grid h-7 w-9 place-items-center text-xs font-medium text-muted-foreground"
      >
        {{ label }}
      </div>
    </div>

    <div ref="grid" role="grid" :aria-label="props.label" class="px-1">
      <!-- A row is keyed by its first day: a positional key would reuse the wrong row on a month change. -->
      <div v-for="week in weeks" :key="week[0]!.iso" role="row" class="grid grid-cols-7 gap-0">
        <button
          v-for="day in week"
          :key="day.iso"
          :type="ButtonType.Button"
          role="gridcell"
          :data-date="day.iso"
          :aria-label="day.name"
          :aria-current="day.isToday ? 'date' : undefined"
          :aria-disabled="day.isDisabled || undefined"
          :data-today="dataAttr(day.isToday)"
          :data-out-of-month="dataAttr(day.isOutOfMonth)"
          :data-disabled="dataAttr(day.isDisabled)"
          :tabindex="day.iso === tabStop ? 0 : -1"
          v-bind="day.attrs"
          :class="day.class"
          @click="onCellClick(day)"
          @keydown="onCellKeydown($event, day)"
        >
          {{ day.date.day }}
        </button>
      </div>
    </div>
  </div>
</template>
