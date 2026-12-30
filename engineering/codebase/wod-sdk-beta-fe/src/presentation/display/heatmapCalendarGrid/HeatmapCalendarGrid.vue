<script lang="ts">
import { Temporal } from 'temporal-polyfill';
import { DaysPerWeek, MonthsPerYear } from '../../../foundation/datetime/TimeUnits';
import { isoWeekdayOf, type Weekday } from '../../../foundation/datetime/Weekday';
import { AriaAttribute, isRightToLeft, Key, PointerKind } from '../../../foundation/dom';
import {
  HeatmapCalendarGridMark,
  type HeatmapCalendarGridCell,
  type HeatmapCalendarGridHint,
} from './HeatmapCalendarGridTypes';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the per-day activity calendar. */
export interface HeatmapCalendarGridProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The days that carry activity; a range day without one draws empty, named by its date. */
  readonly cells: ReadonlyArray<HeatmapCalendarGridCell>;
  /** The first day drawn. Defaults to the day after the same date a year before `to`. */
  readonly from?: Temporal.PlainDate;
  /** The last day drawn. Defaults to `today`. */
  readonly to?: Temporal.PlainDate;
  /** The day that wears the today ring. Defaults to the current ISO date in the runtime's time zone. */
  readonly today?: Temporal.PlainDate;
  /** The chosen day, controlled; `null` chooses none. */
  readonly modelValue?: Temporal.PlainDate | null;
  /** The day chosen at first when uncontrolled. Default `null`. */
  readonly defaultValue?: Temporal.PlainDate | null;
  /** The live state: today's ring pulses, and holds still under reduced motion. */
  readonly isLive?: boolean;
  /** The first weekday of a column. Default the locale's: Sunday for `en`, Monday for `ru` and `uz`. */
  readonly weekStartsOn?: Weekday;
  /** The 12 month labels, January first. Defaults to the locale's short month names. */
  readonly monthLabels?: ReadonlyArray<string>;
  /** The 7 weekday labels, Sunday first. Defaults to the locale's short weekday names. */
  readonly weekdayLabels?: ReadonlyArray<string>;
}

/** @internal The days an arrow key moves the focus, left to right: a week per column, a day per row. */
const ArrowSteps: Readonly<Partial<Record<string, number>>> = {
  [Key.ArrowLeft]: -DaysPerWeek,
  [Key.ArrowRight]: DaysPerWeek,
  [Key.ArrowUp]: -1,
  [Key.ArrowDown]: 1,
};

/** @internal One drawn day. */
interface GridDay {
  readonly key: string;
  readonly date: Temporal.PlainDate;
  readonly column: number;
  readonly row: number;
  readonly label: string;
  readonly fill: string;
  readonly split: string | undefined;
  readonly mark: HeatmapCalendarGridMark | undefined;
  readonly markColour: string;
}

/** @internal A month label and the columns it spans. */
interface MonthMarker {
  readonly key: string;
  readonly month: number;
  readonly column: number;
  readonly span: number;
}

/** @internal The columns a month label needs before the next one, and the most it spans. */
const MonthLabelColumns = 3;
</script>

<script setup lang="ts">
import { computed, nextTick, onMounted, shallowRef, useAttrs, useTemplateRef, watch } from 'vue';
import { weekColumnOf, weekStartOf } from '../../../foundation/datetime/WeekStart';
import { DateNameStyle, monthName, useLocale, weekdayName } from '../../../foundation/i18n';
import { writeDate } from '../../../foundation/i18n/IntlFormatters';
import { useDismissableLayer } from '../../../foundation/primitives';
import { useControlled } from '../../../foundation/state';
import { CoarseHitArea, useRootAttrs } from '../../../foundation/styles';
import { useToday } from '../../../foundation/datetime/hooks/UseMinuteClock';
import HeatmapCalendarGridTooltip from './HeatmapCalendarGridTooltip.vue';
import {
  HeatmapCalendarGridClass,
  HeatmapCalendarGridEmptyFill,
  HeatmapCalendarGridFaintMark,
  HeatmapCalendarGridFills,
  HeatmapCalendarGridMarkColours,
} from './HeatmapCalendarGrid.variants';

/** Renders per-day activity as week columns over weekday rows, month labels above, one button per day. */
defineOptions({ name: 'HeatmapCalendarGrid', inheritAttrs: false });

const props = withDefaults(defineProps<HeatmapCalendarGridProps>(), {
  // An absent value draws the empty range rather than throwing in the walk below.
  cells: () => [],
  from: undefined,
  to: undefined,
  today: undefined,
  modelValue: undefined,
  defaultValue: null,
  isLive: false,
  weekStartsOn: undefined,
  monthLabels: undefined,
  weekdayLabels: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader toggles a day: that day, or `null` when it was already the chosen one. */
  'update:modelValue': [date: Temporal.PlainDate | null];
}>();

const attrs = useAttrs();
// The caller's `aria-label` names the day group, so the root does not take it.
const { classes, rest } = useRootAttrs(() => HeatmapCalendarGridClass.Root, [AriaAttribute.Label]);
const locale = useLocale();
const el = useTemplateRef<HTMLDivElement>('el');
const scroller = useTemplateRef<HTMLDivElement>('scroller');
const localToday = useToday();

const { value: selected, setValue: setSelected } = useControlled<Temporal.PlainDate | null>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue,
  onChange: (next) => emit('update:modelValue', next),
});

/** The day that holds the tab stop once the reader moved it. */
const activeKey = shallowRef<string | null>(null);

/** The shared tooltip, while a day shows it; the template never reads it, so a hover redraws the tooltip alone. */
const hint = shallowRef<HeatmapCalendarGridHint | null>(null);

/** @internal What the tooltip reads the hint from. */
const hintSource = { hint };

/** The pointer type of the last press on a day, so a tap can show the day's label. */
let pressedPointer = '';

/** The weekday of a column's top row. */
const firstWeekday = computed(() => props.weekStartsOn ?? weekStartOf(locale.locale.value));

/** The day that wears the today ring. */
const todayDate = computed(() => props.today ?? localToday.value);

/** The drawn range, first day to last, in order whichever way round the props came. */
const range = computed(() => {
  const last = props.to ?? todayDate.value;
  const first = props.from ?? last.subtract({ years: 1 }).add({ days: 1 });
  return Temporal.PlainDate.compare(first, last) <= 0 ? { first, last } : { first: last, last: first };
});

/** The caller's cells by ISO date; a later cell for the same day wins. */
const cellByDay = computed(() => {
  const map = new Map<string, HeatmapCalendarGridCell>();
  for (const cell of props.cells) map.set(cell.date.toString(), cell);
  return map;
});

/** The days, the week count and the month labels; a label too close to the next one gives way to it. */
const layout = computed(() => {
  const { first, last } = range.value;
  const lookup = cellByDay.value;
  const offset = weekColumnOf(first.dayOfWeek, firstWeekday.value);
  const days: Array<GridDay> = [];
  const markers: Array<{ month: number; column: number }> = [];
  let index = offset;
  for (let date = first; Temporal.PlainDate.compare(date, last) <= 0; date = date.add({ days: 1 })) {
    const column = Math.floor(index / DaysPerWeek);
    const isMonthStart = date.day === 1 || days.length === 0;
    if (isMonthStart && !markers.some((marker) => marker.column === column))
      markers.push({ month: date.month, column });
    days.push(drawDay(date, column, index % DaysPerWeek, lookup.get(date.toString())));
    index += 1;
  }
  const weeks = Math.floor((index - 1) / DaysPerWeek) + 1;
  const months: Array<MonthMarker> = markers
    .filter((marker, at) => (markers[at + 1]?.column ?? Infinity) - marker.column >= MonthLabelColumns)
    .map((marker) => ({
      ...marker,
      key: `${marker.month}-${marker.column}`,
      span: Math.max(1, Math.min(MonthLabelColumns, weeks - marker.column)),
    }));
  return { days, weeks, months };
});

/** The 12 month labels, January first. */
const monthNames = computed(
  () =>
    props.monthLabels ??
    Array.from({ length: MonthsPerYear }, (_unused, at) => monthName(at + 1, locale.locale.value, DateNameStyle.Short)),
);

/** The weekday labels, top row first; every other row stays blank to avoid clutter. */
const weekdayRows = computed(() =>
  Array.from({ length: DaysPerWeek }, (_unused, row) => {
    const day = ((row + firstWeekday.value) % DaysPerWeek) as Weekday;
    const label =
      props.weekdayLabels?.[day] ?? weekdayName(isoWeekdayOf(day), locale.locale.value, DateNameStyle.Short);
    return { day, row, label: row % 2 === 0 ? label : '' };
  }),
);

/** The chosen day as an ISO date. */
const selectedKey = computed(() => selected.value?.toString() ?? null);

/** Today as an ISO date. */
const todayKey = computed(() => todayDate.value.toString());

/** The day that holds the tab stop: the moved-to day, else the chosen day, else today, else the last day. */
const tabStopKey = computed(() => {
  const first = range.value.first.toString();
  const last = range.value.last.toString();
  const isWithin = (key: string | null): key is string => key !== null && key >= first && key <= last;
  const wanted = activeKey.value ?? selectedKey.value ?? (isWithin(todayKey.value) ? todayKey.value : last);
  return isWithin(wanted) ? wanted : last;
});

/** The group's accessible name: the caller's `aria-label`, else the localized range. */
const groupLabel = computed(
  () =>
    (attrs[AriaAttribute.Label] as string | undefined) ??
    locale.t(
      'HeatmapCalendarGrid.label',
      { from: rangeDate(range.value.first), to: rangeDate(range.value.last) },
      'Activity per day, {from} to {to}',
    ),
);

/** The grid tracks: the weekday column, then one column per week. */
const gridStyle = computed(() => ({
  gridTemplateColumns: `1.75rem repeat(${layout.value.weeks}, var(--heatmap-cell))`,
  gridTemplateRows: `auto repeat(${DaysPerWeek}, var(--heatmap-cell))`,
}));

// Escape and a press outside hide the tooltip without moving focus; on a touch screen a tap elsewhere moves none.
useDismissableLayer({
  node: el,
  isEnabled: () => hint.value !== null,
  isPassthrough: true,
  onEscape: hide,
  onOutsidePointerDown: hide,
});

/** Scrolls the newest week into view whenever the range gains or loses weeks. */
watch(() => layout.value.weeks, scrollToNewest, { flush: 'post' });

onMounted(scrollToNewest);

/** Formats a day for the range label. */
function rangeDate(date: Temporal.PlainDate): string {
  const options = { dateStyle: 'medium', timeZone: 'UTC' } as const;
  return writeDate(Date.UTC(date.year, date.month - 1, date.day), locale.locale.value, options);
}

/** Formats a day for the label of a day the caller left out. */
function dayName(date: Temporal.PlainDate): string {
  return writeDate(Date.UTC(date.year, date.month - 1, date.day), locale.locale.value, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** Resolves a day's drawing from its cell. */
function drawDay(
  date: Temporal.PlainDate,
  column: number,
  row: number,
  cell: HeatmapCalendarGridCell | undefined,
): GridDay {
  const level = cell?.level ?? 0;
  const tone = cell?.tone;
  return {
    key: date.toString(),
    date,
    column,
    row,
    label: cell?.label ?? dayName(date),
    fill: (tone && HeatmapCalendarGridFills[tone][level]) || HeatmapCalendarGridEmptyFill,
    split: cell?.split ? (HeatmapCalendarGridFills[cell.split][level] ?? HeatmapCalendarGridEmptyFill) : undefined,
    mark: cell?.mark,
    markColour: markColour(tone, level),
  };
}

/** Resolves a mark colour readable on its fill in either theme. */
function markColour(tone: HeatmapCalendarGridCell['tone'], level: number): string {
  if (!tone || level <= 1) return HeatmapCalendarGridFaintMark;
  const [strong, middle] = HeatmapCalendarGridMarkColours[tone];
  return level >= 3 ? strong : middle;
}

/** Scrolls the grid sideways to its newest week. */
function scrollToNewest(): void {
  const element = scroller.value;
  if (!element) return;
  element.scrollLeft = isRightToLeft(element) ? -element.scrollWidth : element.scrollWidth;
}

/** Shows the shared tooltip at a day's cell. */
function show(event: Event, day: GridDay): void {
  const anchor = event.currentTarget as HTMLElement | null;
  if (anchor) hint.value = { key: day.key, label: day.label, anchor };
}

/** Hides the shared tooltip. */
function hide(): void {
  hint.value = null;
}

/** Shows a day's tooltip under a hovering pointer; a finger shows it by tapping instead. */
function enter(event: PointerEvent, day: GridDay): void {
  if (event.pointerType !== PointerKind.Touch) show(event, day);
}

/** Hides the tooltip when a hovering pointer leaves; a finger leaves at the end of every tap. */
function leave(event: PointerEvent): void {
  if (event.pointerType !== PointerKind.Touch) hide();
}

/** Records the pointer that pressed a day. */
function press(event: PointerEvent): void {
  pressedPointer = event.pointerType;
}

/** Toggles a day, moves the tab stop to it, and shows its label after a tap. */
function choose(event: MouseEvent, day: GridDay): void {
  activeKey.value = day.key;
  setSelected(selectedKey.value === day.key ? null : day.date);
  if (pressedPointer === PointerKind.Touch) show(event, day);
  pressedPointer = '';
}

/** Resolves the day an arrow key moves to; left and right swap where the grid runs right to left. */
function stepped(date: Temporal.PlainDate, key: string): Temporal.PlainDate | null {
  const step = ArrowSteps[key];
  if (step === undefined) return null;
  const isMirrored = Math.abs(step) === DaysPerWeek && isRightToLeft(scroller.value);
  return date.add({ days: isMirrored ? -step : step });
}

/** Moves the tab stop and the focus by arrow keys, Home and End, inside the range. */
async function move(event: KeyboardEvent, day: GridDay): Promise<void> {
  const { first, last } = range.value;
  const next = event.key === Key.Home ? first : event.key === Key.End ? last : stepped(day.date, event.key);
  if (!next) return;
  event.preventDefault();
  if (Temporal.PlainDate.compare(next, first) < 0 || Temporal.PlainDate.compare(next, last) > 0) return;
  activeKey.value = next.toString();
  await nextTick();
  const target = el.value?.querySelector<HTMLElement>(`[data-date="${activeKey.value}"]`);
  target?.focus();
  target?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
}

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes">
    <div ref="scroller" class="overflow-x-auto overscroll-x-contain pb-1" tabindex="-1">
      <div role="group" :aria-label="groupLabel" :class="HeatmapCalendarGridClass.Grid" :style="gridStyle">
        <span
          v-for="month in layout.months"
          :key="month.key"
          aria-hidden="true"
          :class="HeatmapCalendarGridClass.Month"
          :style="{ gridColumn: `${month.column + 2} / span ${month.span}` }"
          >{{ monthNames[month.month - 1] }}</span
        >
        <span
          v-for="weekday in weekdayRows"
          :key="weekday.day"
          aria-hidden="true"
          :class="HeatmapCalendarGridClass.Weekday"
          :style="{ gridRow: weekday.row + 2 }"
          >{{ weekday.label }}</span
        >
        <button
          v-for="day in layout.days"
          :key="day.key"
          type="button"
          :data-date="day.key"
          :tabindex="day.key === tabStopKey ? 0 : -1"
          :aria-label="day.label"
          :aria-pressed="day.key === selectedKey"
          :aria-current="day.key === todayKey ? 'date' : undefined"
          :class="[
            HeatmapCalendarGridClass.Day,
            day.fill,
            day.key === selectedKey && HeatmapCalendarGridClass.Chosen,
            CoarseHitArea.After,
          ]"
          :style="{ gridColumn: day.column + 2, gridRow: day.row + 2 }"
          @pointerenter="enter($event, day)"
          @pointerleave="leave"
          @pointerdown="press"
          @click="choose($event, day)"
          @keydown="move($event, day)"
          @focus="show($event, day)"
          @blur="hide"
        >
          <span v-if="day.split" aria-hidden="true" :class="[HeatmapCalendarGridClass.Split, day.split]" />
          <svg
            v-if="day.mark === HeatmapCalendarGridMark.Cross"
            viewBox="0 0 8 8"
            aria-hidden="true"
            data-mark="cross"
            data-icon
            class="relative size-2"
            :class="day.markColour"
          >
            <path d="M1.5 1.5l5 5M6.5 1.5l-5 5" stroke="currentColor" stroke-linecap="round" />
          </svg>
          <svg
            v-else-if="day.mark === HeatmapCalendarGridMark.Half"
            viewBox="0 0 8 8"
            aria-hidden="true"
            data-mark="half"
            data-icon
            class="relative size-2"
            :class="day.markColour"
          >
            <circle cx="4" cy="4" r="3" fill="none" stroke="currentColor" />
            <path d="M4 1a3 3 0 0 1 0 6z" fill="currentColor" />
          </svg>
          <template v-if="day.key === todayKey">
            <span
              v-if="day.key === selectedKey"
              aria-hidden="true"
              data-today="dot"
              :class="[HeatmapCalendarGridClass.TodayDot, isLive && HeatmapCalendarGridClass.Live]"
            />
            <span
              v-else
              aria-hidden="true"
              data-today="ring"
              :class="[HeatmapCalendarGridClass.TodayRing, isLive && HeatmapCalendarGridClass.Live]"
            />
          </template>
        </button>
      </div>
    </div>
    <HeatmapCalendarGridTooltip :source="hintSource" />
  </div>
</template>
